export interface Env {
  ASSETS_BUCKET: R2Bucket;
  UPLOAD_KEY: string;
  VAPID_PUBLIC_KEY: string;
  VAPID_PRIVATE_KEY: string;
}

// Bolivia has no daylight saving and is always UTC-4.
const TIMEZONE_UTC_OFFSET_HOURS = 4;

// A reminder fires once the appointment is between these two windows away
// (the cron runs every 10 minutes, so a 20-minute window guarantees each
// booking is checked at least once inside it).
const REMINDER_WINDOW_MIN_MS = 110 * 60 * 1000;
const REMINDER_WINDOW_MAX_MS = 130 * 60 * 1000;

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Upload-Key',
};

function withCors(res: Response): Response {
  const newRes = new Response(res.body, res);
  for (const [k, v] of Object.entries(CORS_HEADERS)) {
    newRes.headers.set(k, v);
  }
  return newRes;
}

function json(data: unknown, status = 200): Response {
  return withCors(
    new Response(JSON.stringify(data), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  );
}

function isAuthorized(request: Request, env: Env): boolean {
  const key = request.headers.get('X-Upload-Key');
  return !!env.UPLOAD_KEY && key === env.UPLOAD_KEY;
}

interface Booking {
  id: string;
  nombre: string;
  telefono: string;
  servicio: string;
  precio: number | null;
  fecha: string; // YYYY-MM-DD
  hora: string; // e.g. "3:00 PM"
  confirmed: boolean;
  reminderSent: boolean;
  createdAt: string;
}

interface Review {
  id: string;
  nombre: string;
  estrellas: number; // 1-5
  mensaje: string;
  imagen?: string; // base64 data URI of the client's nail photo, optional
  createdAt: string;
}

interface PushSubscriptionData {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

// ---------- base64url helpers ----------

function base64UrlToUint8Array(base64url: string): Uint8Array {
  // Strip anything that isn't valid base64url (guards against stray control
  // characters that can get pasted in when setting the secret via a terminal).
  const cleaned = base64url.replace(/[^A-Za-z0-9_-]/g, '');
  const padding = '='.repeat((4 - (cleaned.length % 4)) % 4);
  const base64 = (cleaned + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}

function uint8ArrayToBase64Url(bytes: Uint8Array): string {
  let str = '';
  for (let i = 0; i < bytes.length; i++) str += String.fromCharCode(bytes[i]);
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// ---------- Web Push (VAPID, payload-less) ----------

async function getVapidPrivateKey(env: Env): Promise<CryptoKey> {
  const priv = base64UrlToUint8Array(env.VAPID_PRIVATE_KEY.trim());
  const pub = base64UrlToUint8Array(env.VAPID_PUBLIC_KEY.trim());
  const x = pub.slice(1, 33);
  const y = pub.slice(33, 65);
  const jwk: JsonWebKey = {
    kty: 'EC',
    crv: 'P-256',
    x: uint8ArrayToBase64Url(x),
    y: uint8ArrayToBase64Url(y),
    d: uint8ArrayToBase64Url(priv),
    ext: true,
  };
  return crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
}

async function buildVapidJWT(env: Env, audience: string): Promise<string> {
  const header = { typ: 'JWT', alg: 'ES256' };
  const payload = {
    aud: audience,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: 'mailto:contacto@carlitanails.com',
  };
  const encoder = new TextEncoder();
  const headerB64 = uint8ArrayToBase64Url(encoder.encode(JSON.stringify(header)));
  const payloadB64 = uint8ArrayToBase64Url(encoder.encode(JSON.stringify(payload)));
  const signingInput = `${headerB64}.${payloadB64}`;

  const key = await getVapidPrivateKey(env);
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    encoder.encode(signingInput)
  );
  const sigB64 = uint8ArrayToBase64Url(new Uint8Array(signature));
  return `${signingInput}.${sigB64}`;
}

async function sendWebPush(env: Env, subscription: PushSubscriptionData): Promise<{ ok: boolean; status?: number; body?: string; error?: string }> {
  try {
    const endpointUrl = new URL(subscription.endpoint);
    const audience = `${endpointUrl.protocol}//${endpointUrl.host}`;
    const jwt = await buildVapidJWT(env, audience);

    const res = await fetch(subscription.endpoint, {
      method: 'POST',
      headers: {
        Authorization: `vapid t=${jwt}, k=${env.VAPID_PUBLIC_KEY}`,
        TTL: '86400',
        'Content-Length': '0',
      },
    });
    const body = await res.text().catch(() => '');
    return { ok: res.ok, status: res.status, body };
  } catch (e: any) {
    console.error('sendWebPush failed', e);
    return { ok: false, error: e?.message || String(e) };
  }
}

// ---------- Appointment time helpers ----------

function parseAppointmentTimestamp(fecha: string, hora: string): number | null {
  const match = hora.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const meridiem = match[3].toUpperCase();
  if (meridiem === 'PM' && hours !== 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;

  const dateParts = fecha.split('-').map(Number);
  if (dateParts.length !== 3) return null;
  const [year, month, day] = dateParts;

  // fecha/hora represent local Bolivia time; convert to a UTC timestamp.
  return Date.UTC(year, month - 1, day, hours + TIMEZONE_UTC_OFFSET_HOURS, minutes);
}

async function checkAndSendReminders(env: Env): Promise<{ checked: number; sent: number }> {
  const subObject = await env.ASSETS_BUCKET.get('push-subscription.json');
  if (!subObject) return { checked: 0, sent: 0 }; // Nobody has enabled notifications yet.
  const subscription: PushSubscriptionData = JSON.parse(await subObject.text());

  const listed = await env.ASSETS_BUCKET.list({ prefix: 'bookings/' });
  const now = Date.now();
  let checked = 0;
  let sent = 0;

  for (const item of listed.objects) {
    const obj = await env.ASSETS_BUCKET.get(item.key);
    if (!obj) continue;
    const booking: Booking = JSON.parse(await obj.text());

    if (!booking.confirmed || booking.reminderSent) continue;
    checked++;

    const appointmentTs = parseAppointmentTimestamp(booking.fecha, booking.hora);
    if (appointmentTs === null) continue;

    const msUntil = appointmentTs - now;
    if (msUntil >= REMINDER_WINDOW_MIN_MS && msUntil <= REMINDER_WINDOW_MAX_MS) {
      const result = await sendWebPush(env, subscription);
      if (result.ok) {
        sent++;
        booking.reminderSent = true;
        await env.ASSETS_BUCKET.put(item.key, JSON.stringify(booking), {
          httpMetadata: { contentType: 'application/json' },
        });
      }
    }
  }

  return { checked, sent };
}

// Fires a push to the owner the instant a new booking comes in — a safety net for when
// the client opens WhatsApp but never actually presses send inside the app (a real case
// that happened: the booking was saved here, but the owner never got the WhatsApp message
// and had no other way to find out). Best-effort: silently no-ops if push isn't set up yet.
async function notifyOwnerOfNewBooking(env: Env): Promise<void> {
  try {
    const subObject = await env.ASSETS_BUCKET.get('push-subscription.json');
    if (!subObject) return;
    const subscription: PushSubscriptionData = JSON.parse(await subObject.text());
    await sendWebPush(env, subscription);
  } catch (e) {
    console.error('notifyOwnerOfNewBooking failed', e);
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === 'OPTIONS') {
      return withCors(new Response(null, { status: 204 }));
    }

    // GET /file/<folder>/<filename> - public, serves the stored asset
    if (request.method === 'GET' && path.startsWith('/file/')) {
      const key = decodeURIComponent(path.slice('/file/'.length));
      const object = await env.ASSETS_BUCKET.get(key);
      if (!object) {
        return withCors(new Response('Not found', { status: 404 }));
      }
      const headers = new Headers();
      object.writeHttpMetadata(headers);
      headers.set('etag', object.httpEtag);
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      return withCors(new Response(object.body, { headers }));
    }

    // GET /list?folder=logos - public, lists filenames in a folder (used for asset recovery)
    if (request.method === 'GET' && path === '/list') {
      const folder = url.searchParams.get('folder') || '';
      const listed = await env.ASSETS_BUCKET.list({ prefix: folder ? `${folder}/` : undefined });
      return json({ files: listed.objects.map((o) => o.key) });
    }

    // GET /config - public, returns the saved app configuration JSON
    if (request.method === 'GET' && path === '/config') {
      const object = await env.ASSETS_BUCKET.get('config/config.json');
      if (!object) return json(null);
      const text = await object.text();
      return withCors(new Response(text, { headers: { 'Content-Type': 'application/json' } }));
    }

    // POST /config - protected, overwrites the saved app configuration JSON
    if (request.method === 'POST' && path === '/config') {
      if (!isAuthorized(request, env)) return json({ error: 'Unauthorized' }, 401);
      const body = await request.text();
      await env.ASSETS_BUCKET.put('config/config.json', body, {
        httpMetadata: { contentType: 'application/json' },
      });
      return json({ success: true });
    }

    // DELETE /file/<folder>/<filename> - protected, removes a stored asset
    if (request.method === 'DELETE' && path.startsWith('/file/')) {
      if (!isAuthorized(request, env)) return json({ error: 'Unauthorized' }, 401);
      const key = decodeURIComponent(path.slice('/file/'.length));
      await env.ASSETS_BUCKET.delete(key);
      return json({ success: true });
    }

    // POST /upload?folder=logos&filename=main-logo_123.webp - protected, stores a binary asset
    if (request.method === 'POST' && path === '/upload') {
      if (!isAuthorized(request, env)) return json({ error: 'Unauthorized' }, 401);

      const folder = url.searchParams.get('folder') || 'misc';
      const filename = url.searchParams.get('filename');
      if (!filename) return json({ error: 'Missing filename' }, 400);

      const contentType = request.headers.get('Content-Type') || 'application/octet-stream';
      const objectKey = `${folder}/${filename}`;
      const body = await request.arrayBuffer();

      await env.ASSETS_BUCKET.put(objectKey, body, {
        httpMetadata: { contentType },
      });

      return json({ url: `${url.origin}/file/${objectKey}` });
    }

    // POST /bookings - public, creates a new booking record when a client finishes the wizard
    if (request.method === 'POST' && path === '/bookings') {
      const data = await request.json<Partial<Booking>>();
      if (!data.fecha || !data.hora || !data.nombre) {
        return json({ error: 'Missing required booking fields' }, 400);
      }

      const configObj = await env.ASSETS_BUCKET.get('config/config.json');
      if (configObj) {
        try {
          const config = JSON.parse(await configObj.text());
          const blockedDates: string[] = Array.isArray(config.blockedDates) ? config.blockedDates : [];
          if (blockedDates.includes(data.fecha)) {
            return json({ error: 'day_blocked', message: 'Ese día no se trabaja. Por favor elige otra fecha.' }, 409);
          }
        } catch {
          // If config is malformed, don't block bookings over it.
        }
      }

      const id = `booking_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const booking: Booking = {
        id,
        nombre: data.nombre,
        telefono: data.telefono || '',
        servicio: data.servicio || '',
        precio: typeof data.precio === 'number' ? data.precio : null,
        fecha: data.fecha,
        hora: data.hora,
        confirmed: false,
        reminderSent: false,
        createdAt: new Date().toISOString(),
      };

      await env.ASSETS_BUCKET.put(`bookings/${id}.json`, JSON.stringify(booking), {
        httpMetadata: { contentType: 'application/json' },
      });

      // Notify the owner right away, in case the client never actually presses send
      // inside WhatsApp — don't make the client wait for this to finish.
      ctx.waitUntil(notifyOwnerOfNewBooking(env));

      return json({ id });
    }

    // GET /bookings/taken?fecha=YYYY-MM-DD - public, lists which hours are already booked that day.
    // Exposes only the occupied time slots, never client names/phones, so it's safe for the public wizard.
    if (request.method === 'GET' && path === '/bookings/taken') {
      const fecha = url.searchParams.get('fecha');
      if (!fecha) return json({ error: 'Missing fecha' }, 400);
      const listed = await env.ASSETS_BUCKET.list({ prefix: 'bookings/' });
      const horas: string[] = [];
      for (const item of listed.objects) {
        const obj = await env.ASSETS_BUCKET.get(item.key);
        if (!obj) continue;
        const booking: Booking = JSON.parse(await obj.text());
        if (booking.fecha === fecha) horas.push(booking.hora);
      }
      return json({ horas });
    }

    // GET /bookings?id=X - public, fetches a booking's details (used by the confirmation page)
    if (request.method === 'GET' && path === '/bookings') {
      const id = url.searchParams.get('id');
      if (!id) return json({ error: 'Missing id' }, 400);
      const obj = await env.ASSETS_BUCKET.get(`bookings/${id}.json`);
      if (!obj) return json({ error: 'Not found' }, 404);
      const text = await obj.text();
      return withCors(new Response(text, { headers: { 'Content-Type': 'application/json' } }));
    }

    // GET /bookings/list - protected, returns every booking (used by the owner's agenda view)
    if (request.method === 'GET' && path === '/bookings/list') {
      if (!isAuthorized(request, env)) return json({ error: 'Unauthorized' }, 401);
      const listed = await env.ASSETS_BUCKET.list({ prefix: 'bookings/' });
      const bookings: Booking[] = [];
      for (const item of listed.objects) {
        const obj = await env.ASSETS_BUCKET.get(item.key);
        if (obj) bookings.push(JSON.parse(await obj.text()));
      }
      return json({ bookings });
    }

    // POST /bookings/confirm - public (the link is only ever shared with the business owner), marks a booking confirmed
    if (request.method === 'POST' && path === '/bookings/confirm') {
      const data = await request.json<{ id?: string }>();
      if (!data.id) return json({ error: 'Missing id' }, 400);
      const key = `bookings/${data.id}.json`;
      const obj = await env.ASSETS_BUCKET.get(key);
      if (!obj) return json({ error: 'Not found' }, 404);
      const booking: Booking = JSON.parse(await obj.text());
      booking.confirmed = true;
      await env.ASSETS_BUCKET.put(key, JSON.stringify(booking), {
        httpMetadata: { contentType: 'application/json' },
      });
      return json({ success: true, booking });
    }

    // POST /reviews - public, saves a client's star rating + written review
    if (request.method === 'POST' && path === '/reviews') {
      const data = await request.json<Partial<Review>>();
      if (!data.nombre || !data.estrellas) {
        return json({ error: 'Missing required review fields' }, 400);
      }
      const estrellas = Math.min(5, Math.max(1, Math.round(data.estrellas)));
      const mensaje = (data.mensaje || '').slice(0, 500);

      const id = `review_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const review: Review = {
        id,
        nombre: data.nombre.slice(0, 100),
        estrellas,
        mensaje,
        imagen: typeof data.imagen === 'string' && data.imagen.startsWith('data:image/') ? data.imagen : undefined,
        createdAt: new Date().toISOString(),
      };

      await env.ASSETS_BUCKET.put(`reviews/${id}.json`, JSON.stringify(review), {
        httpMetadata: { contentType: 'application/json' },
      });

      return json({ id });
    }

    // GET /reviews/public - public, returns every saved review (for the "Reseñas" read-only view
    // on the Welcome screen; contains no private client data like phone numbers).
    if (request.method === 'GET' && path === '/reviews/public') {
      const listed = await env.ASSETS_BUCKET.list({ prefix: 'reviews/' });
      const reviews: Review[] = [];
      for (const item of listed.objects) {
        const obj = await env.ASSETS_BUCKET.get(item.key);
        if (obj) reviews.push(JSON.parse(await obj.text()));
      }
      reviews.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      return json({ reviews });
    }

    // GET /reviews/list - protected, returns every saved review (for the owner's panel)
    if (request.method === 'GET' && path === '/reviews/list') {
      if (!isAuthorized(request, env)) return json({ error: 'Unauthorized' }, 401);
      const listed = await env.ASSETS_BUCKET.list({ prefix: 'reviews/' });
      const reviews: Review[] = [];
      for (const item of listed.objects) {
        const obj = await env.ASSETS_BUCKET.get(item.key);
        if (obj) reviews.push(JSON.parse(await obj.text()));
      }
      return json({ reviews });
    }

    // POST /push/subscribe - protected, stores the business owner's push subscription
    if (request.method === 'POST' && path === '/push/subscribe') {
      if (!isAuthorized(request, env)) return json({ error: 'Unauthorized' }, 401);
      const body = await request.text();
      await env.ASSETS_BUCKET.put('push-subscription.json', body, {
        httpMetadata: { contentType: 'application/json' },
      });
      return json({ success: true });
    }

    // POST /push/test - protected, sends an immediate test notification (for the "activate" flow)
    if (request.method === 'POST' && path === '/push/test') {
      if (!isAuthorized(request, env)) return json({ error: 'Unauthorized' }, 401);
      const subObject = await env.ASSETS_BUCKET.get('push-subscription.json');
      if (!subObject) return json({ error: 'No subscription saved yet' }, 400);
      const subscription: PushSubscriptionData = JSON.parse(await subObject.text());
      const result = await sendWebPush(env, subscription);
      return json({ success: result.ok, status: result.status, body: result.body, error: result.error });
    }

    // POST /push/run-check - protected, manually runs the reminder check right now (for testing,
    // instead of waiting for the next cron tick).
    if (request.method === 'POST' && path === '/push/run-check') {
      if (!isAuthorized(request, env)) return json({ error: 'Unauthorized' }, 401);
      const result = await checkAndSendReminders(env);
      return json(result);
    }

    return withCors(new Response('Not found', { status: 404 }));
  },

  // Runs on the cron schedule defined in wrangler.toml. Checks all confirmed bookings and
  // sends a push notification to the business owner ~2 hours before each appointment.
  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(checkAndSendReminders(env));
  },
};
