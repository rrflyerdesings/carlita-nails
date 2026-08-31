/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const WORKER_URL = ((import.meta as any).env.VITE_CF_WORKER_URL || '').replace(/\/+$/, '');
const UPLOAD_KEY = (import.meta as any).env.VITE_CF_UPLOAD_KEY || '';
export const VAPID_PUBLIC_KEY = (import.meta as any).env.VITE_CF_VAPID_PUBLIC_KEY || '';

/**
 * Returns true if the Cloudflare Worker URL is configured in the environment.
 */
export function isCloudflareConfigured(): boolean {
  return !!WORKER_URL;
}

/**
 * Converts a display name like "Esmaltado En Gel Manos" into a clean,
 * URL-safe slug like "esmaltado-en-gel-manos", for use in storage filenames.
 */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // strip accents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

/**
 * Returns true if a given asset URL was served by our own Cloudflare Worker
 * (as opposed to a locally bundled asset or a base64 data URI).
 */
export function isCloudflareAssetUrl(val: string): boolean {
  return !!val && val.includes('/file/');
}

/**
 * Helper to convert a dataURI base64 string to a Blob.
 */
export function base64ToBlob(base64Str: string): Blob {
  const parts = base64Str.split(',');
  const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/png';
  const bstr = atob(parts[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

/**
 * Compresses an image and converts it to WebP format using a canvas.
 * Falls back to JPEG if WebP generation isn't supported.
 */
export function compressImageToBlob(
  base64Str: string,
  maxDimension: number,
  quality: number = 0.8
): Promise<{ blob: Blob; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = base64Str;
    img.onload = () => {
      let width = img.width;
      let height = img.height;

      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve({ blob, mimeType: 'image/webp' });
            } else {
              canvas.toBlob(
                (jpegBlob) => {
                  if (jpegBlob) {
                    resolve({ blob: jpegBlob, mimeType: 'image/jpeg' });
                  } else {
                    reject(new Error('Canvas conversion to Blob failed.'));
                  }
                },
                'image/jpeg',
                quality
              );
            }
          },
          'image/webp',
          quality
        );
      } else {
        reject(new Error('Could not get 2D context from canvas.'));
      }
    };
    img.onerror = () => {
      reject(new Error('Failed to load image for compression.'));
    };
  });
}

/**
 * Uploads an image or video asset to the Cloudflare Worker (backed by R2) and returns the public URL.
 */
export async function uploadAssetToCloudflare(
  base64OrFile: string | File | Blob,
  folder: 'logos' | 'categories' | 'services' | 'videos' | 'gallery',
  customFileName?: string
): Promise<string> {
  if (!WORKER_URL) {
    throw new Error('Cloudflare Worker no está configurado.');
  }

  let blob: Blob;
  let mimeType = 'image/webp';
  let fileExtension = 'webp';

  if (base64OrFile instanceof File) {
    blob = base64OrFile;
    mimeType = base64OrFile.type;
    fileExtension = base64OrFile.name.split('.').pop() || 'png';
  } else if (base64OrFile instanceof Blob) {
    blob = base64OrFile;
    mimeType = base64OrFile.type;
    if (mimeType.includes('mp4')) fileExtension = 'mp4';
    else if (mimeType.includes('webm')) fileExtension = 'webm';
    else if (mimeType.includes('webp')) fileExtension = 'webp';
    else if (mimeType.includes('jpeg') || mimeType.includes('jpg')) fileExtension = 'jpg';
    else if (mimeType.includes('png')) fileExtension = 'png';
    else fileExtension = mimeType.split('/')[1] || 'bin';
  } else if (typeof base64OrFile === 'string' && base64OrFile.startsWith('data:')) {
    if (folder === 'videos') {
      blob = base64ToBlob(base64OrFile);
      mimeType = blob.type;
      if (mimeType.includes('webm')) fileExtension = 'webm';
      else fileExtension = 'mp4';
    } else {
      let maxDimension = 800;
      if (folder === 'logos') maxDimension = 1200;
      if (folder === 'categories') maxDimension = 600;
      if (folder === 'services') maxDimension = 800;
      if (folder === 'gallery') maxDimension = 1400;

      try {
        const compressed = await compressImageToBlob(base64OrFile, maxDimension, 0.85);
        blob = compressed.blob;
        mimeType = compressed.mimeType;
        fileExtension = mimeType.split('/')[1] || 'webp';
      } catch (err) {
        console.warn('Image compression failed, uploading raw base64 instead:', err);
        blob = base64ToBlob(base64OrFile);
        mimeType = blob.type;
        fileExtension = mimeType.split('/')[1] || 'png';
      }
    }
  } else {
    throw new Error('Formato de recurso no soportado.');
  }

  const timestamp = Date.now();
  const sanitizedName = customFileName
    ? customFileName.toLowerCase().replace(/[^a-z0-9_-]/g, '_')
    : `${folder}_asset`;
  const fileName = `${sanitizedName}_${timestamp}.${fileExtension}`;

  const res = await fetch(
    `${WORKER_URL}/upload?folder=${encodeURIComponent(folder)}&filename=${encodeURIComponent(fileName)}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': mimeType,
        'X-Upload-Key': UPLOAD_KEY,
      },
      body: blob,
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Error subiendo archivo a Cloudflare: ${res.status} ${errText}`);
  }

  const data = await res.json();
  if (!data?.url) {
    throw new Error('No se pudo recuperar la URL pública del archivo subido.');
  }

  return `${data.url}?t=${timestamp}`;
}

/**
 * Helper to recover uploaded assets directly by inspecting files in the Worker's R2 bucket.
 * This ensures that any uploaded images in logos, categories, services, or videos are never lost,
 * even if the config.json write itself failed for some reason.
 */
export async function recoverAssetsFromBucket(): Promise<{
  logo?: string;
  categoryIcons?: Record<string, any>;
  serviceIcons?: Record<string, any>;
  introVideo?: string;
}> {
  const recovered: {
    logo?: string;
    categoryIcons?: Record<string, any>;
    serviceIcons?: Record<string, any>;
    introVideo?: string;
  } = {};

  if (!WORKER_URL) return recovered;

  const listFolder = async (folder: string): Promise<string[]> => {
    try {
      const res = await fetch(`${WORKER_URL}/list?folder=${encodeURIComponent(folder)}`);
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data?.files) ? data.files : [];
    } catch {
      return [];
    }
  };

  const toUrl = (key: string) => `${WORKER_URL}/file/${key}`;

  try {
    const logoFiles = await listFolder('logos');
    if (logoFiles.length > 0) {
      recovered.logo = toUrl([...logoFiles].sort().reverse()[0]);
    }

    const catFiles = await listFolder('categories');
    if (catFiles.length > 0) {
      recovered.categoryIcons = {};
      for (const catKey of ['nuevo_set', 'relleno', 'retiro'] as const) {
        const matched = catFiles.find((f) => f.toLowerCase().includes(catKey));
        if (matched) {
          recovered.categoryIcons[catKey] = {
            type: 'image',
            value: toUrl(matched),
            scale: 1,
            positionX: 0,
            positionY: 0,
            fitMode: 'cover',
          };
        }
      }
    }

    const srvFiles = await listFolder('services');
    if (srvFiles.length > 0) {
      recovered.serviceIcons = {};
      for (const file of srvFiles) {
        const name = file.split('/').pop() || '';
        if (!name || name.startsWith('.')) continue;
        let extractedId = name.replace(/^service-/, '').replace(/_\d+\.[a-zA-Z0-9]+$/, '');
        if (!extractedId) {
          extractedId = name.split('_')[0].replace(/^service-/, '');
        }
        if (extractedId) {
          recovered.serviceIcons[extractedId] = {
            type: 'image',
            value: toUrl(file),
            scale: 1,
            positionX: 0,
            positionY: 0,
            fitMode: 'cover',
          };
        }
      }
    }

    const vidFiles = await listFolder('videos');
    if (vidFiles.length > 0) {
      recovered.introVideo = toUrl([...vidFiles].sort().reverse()[0]);
    }
  } catch (e) {
    console.warn('Exception during Cloudflare bucket assets recovery:', e);
  }

  return recovered;
}

/**
 * Saves the combined app configuration (assets, services, social links) to the Worker,
 * which stores it as config/config.json in R2.
 */
export async function saveConfigToCloudflare(configObj: any): Promise<void> {
  if (!WORKER_URL) return;

  const assets = configObj?.assets || {};
  let services = configObj?.services || [];
  if (services && Array.isArray(services)) {
    services = services.map((s: any) => {
      const mappedService = { ...s };
      mappedService.visible = s.activo;

      if (assets?.serviceIcons) {
        const customIcon = assets.serviceIcons[s.id];
        if (customIcon) {
          if (customIcon.type === 'image') {
            mappedService.icon = {
              type: 'custom-image',
              url: customIcon.value,
              scale: customIcon.scale ?? 1,
              positionX: customIcon.positionX ?? 0,
              positionY: customIcon.positionY ?? 0,
              fitMode: 'cover',
            };
          } else {
            delete mappedService.icon;
          }
        } else if (s.icon && s.icon.type === 'custom-image') {
          mappedService.icon = s.icon;
        }
      } else if (s.icon && s.icon.type === 'custom-image') {
        mappedService.icon = s.icon;
      }
      return mappedService;
    });
  }

  configObj.services = services;

  const payload = {
    assets: configObj.assets,
    services: configObj.services,
    socialLinks: configObj.socialLinks,
    retiroPrevio: configObj.retiroPrevio,
    galleryImages: configObj.galleryImages,
    categories: configObj.categories,
    blockedDates: configObj.blockedDates,
    updated_at: new Date().toISOString(),
  };

  const res = await fetch(`${WORKER_URL}/config`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Upload-Key': UPLOAD_KEY,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Error guardando configuración en Cloudflare: ${res.status} ${errText}`);
  }
}

/**
 * Loads the app configuration from the Worker's config/config.json,
 * and supplements it with any uploaded assets recovered directly from the bucket.
 */
export async function loadConfigFromCloudflare(): Promise<any | null> {
  if (!WORKER_URL) return null;

  let loadedConfig: any = null;

  try {
    const res = await fetch(`${WORKER_URL}/config`);
    if (res.ok) {
      const data = await res.json();
      if (data) {
        loadedConfig = {
          assets: data.assets || {},
          services: data.services,
          socialLinks: data.socialLinks,
          retiroPrevio: data.retiroPrevio,
          galleryImages: data.galleryImages,
          categories: data.categories,
          blockedDates: data.blockedDates,
        };
      }
    }
  } catch (err) {
    console.warn('Exception loading config from Cloudflare:', err);
  }

  try {
    const bucketAssets = await recoverAssetsFromBucket();
    if (bucketAssets) {
      if (!loadedConfig) loadedConfig = { assets: {} };
      if (!loadedConfig.assets) loadedConfig.assets = {};

      if (bucketAssets.logo) loadedConfig.assets.logo = bucketAssets.logo;
      if (bucketAssets.introVideo) loadedConfig.assets.introVideo = bucketAssets.introVideo;
      if (bucketAssets.categoryIcons) {
        loadedConfig.assets.categoryIcons = {
          ...(loadedConfig.assets.categoryIcons || {}),
          ...bucketAssets.categoryIcons,
        };
      }
      if (bucketAssets.serviceIcons) {
        loadedConfig.assets.serviceIcons = {
          ...(loadedConfig.assets.serviceIcons || {}),
          ...bucketAssets.serviceIcons,
        };
      }
    }
  } catch (e) {
    console.warn('Bucket recovery pass error:', e);
  }

  return loadedConfig;
}

// ---------- Bookings & appointment reminders ----------

export interface BookingPayload {
  nombre: string;
  telefono: string;
  servicio: string;
  precio: number | null;
  fecha: string;
  hora: string;
}

/**
 * Saves a new booking to Cloudflare so the business owner can later confirm it
 * and (once confirmed) automatically get a reminder push ~2 hours before.
 * Returns the booking id, or null if Cloudflare isn't configured / the request failed.
 */
export async function createBooking(payload: BookingPayload): Promise<{ id: string | null; error?: string; message?: string }> {
  if (!WORKER_URL) return { id: null };
  try {
    const res = await fetch(`${WORKER_URL}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      return { id: null, error: data?.error, message: data?.message };
    }
    return { id: data?.id || null };
  } catch (e) {
    console.warn('createBooking failed:', e);
    return { id: null };
  }
}

export async function fetchBooking(id: string): Promise<any | null> {
  if (!WORKER_URL) return null;
  try {
    const res = await fetch(`${WORKER_URL}/bookings?id=${encodeURIComponent(id)}`);
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    console.warn('fetchBooking failed:', e);
    return null;
  }
}

export interface Booking {
  id: string;
  nombre: string;
  telefono: string;
  servicio: string;
  precio: number | null;
  fecha: string;
  hora: string;
  confirmed: boolean;
  reminderSent: boolean;
  createdAt: string;
}

/**
 * Lists every saved booking (for the owner's agenda view). Requires the upload key.
 */
export async function listBookings(): Promise<Booking[]> {
  if (!WORKER_URL) return [];
  try {
    const res = await fetch(`${WORKER_URL}/bookings/list`, {
      headers: { 'X-Upload-Key': UPLOAD_KEY },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.bookings) ? data.bookings : [];
  } catch (e) {
    console.warn('listBookings failed:', e);
    return [];
  }
}

/**
 * Returns the list of hour slots already booked on a given date (e.g. ["10:00 AM", "3:00 PM"]).
 * Public and privacy-safe: reveals only occupied time slots, no client details.
 */
export async function getTakenHours(fecha: string): Promise<string[]> {
  if (!WORKER_URL || !fecha) return [];
  try {
    const res = await fetch(`${WORKER_URL}/bookings/taken?fecha=${encodeURIComponent(fecha)}`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.horas) ? data.horas : [];
  } catch (e) {
    console.warn('getTakenHours failed:', e);
    return [];
  }
}

export interface ReviewPayload {
  nombre: string;
  estrellas: number;
  mensaje: string;
  imagen?: string;
}

/**
 * Saves a client's star rating + written review.
 */
export async function submitReview(payload: ReviewPayload): Promise<string | null> {
  if (!WORKER_URL) return null;
  try {
    const res = await fetch(`${WORKER_URL}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.id || null;
  } catch (e) {
    console.warn('submitReview failed:', e);
    return null;
  }
}

export interface Review {
  id: string;
  nombre: string;
  estrellas: number;
  mensaje: string;
  imagen?: string;
  createdAt: string;
}

/**
 * Fetches every saved review for the public, read-only "Reseñas" view on the Welcome screen.
 */
export async function getPublicReviews(): Promise<Review[]> {
  if (!WORKER_URL) return [];
  try {
    const res = await fetch(`${WORKER_URL}/reviews/public`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.reviews) ? data.reviews : [];
  } catch (e) {
    console.warn('getPublicReviews failed:', e);
    return [];
  }
}

/**
 * Lists every saved review (for the owner's moderation view in the Panel). Requires the upload key.
 */
export async function listReviews(): Promise<Review[]> {
  if (!WORKER_URL) return [];
  try {
    const res = await fetch(`${WORKER_URL}/reviews/list`, {
      headers: { 'X-Upload-Key': UPLOAD_KEY },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.reviews) ? data.reviews : [];
  } catch (e) {
    console.warn('listReviews failed:', e);
    return [];
  }
}

/**
 * Permanently deletes a review (used by the owner to remove inappropriate content).
 */
export async function deleteReview(id: string): Promise<boolean> {
  if (!WORKER_URL) return false;
  try {
    const res = await fetch(`${WORKER_URL}/file/${encodeURIComponent(`reviews/${id}.json`)}`, {
      method: 'DELETE',
      headers: { 'X-Upload-Key': UPLOAD_KEY },
    });
    return res.ok;
  } catch (e) {
    console.warn('deleteReview failed:', e);
    return false;
  }
}

/**
 * Cancels (permanently deletes) a booking, freeing up its date/time slot for other clients.
 */
export async function cancelBooking(id: string): Promise<boolean> {
  if (!WORKER_URL) return false;
  try {
    const res = await fetch(`${WORKER_URL}/file/${encodeURIComponent(`bookings/${id}.json`)}`, {
      method: 'DELETE',
      headers: { 'X-Upload-Key': UPLOAD_KEY },
    });
    return res.ok;
  } catch (e) {
    console.warn('cancelBooking failed:', e);
    return false;
  }
}

export async function confirmBooking(id: string): Promise<boolean> {
  if (!WORKER_URL) return false;
  try {
    const res = await fetch(`${WORKER_URL}/bookings/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    return res.ok;
  } catch (e) {
    console.warn('confirmBooking failed:', e);
    return false;
  }
}

/**
 * Registers the service worker (if needed), asks for notification permission, subscribes
 * to Web Push, and saves that subscription on the Worker so it can send reminders.
 */
export async function enablePushNotifications(): Promise<{ success: boolean; error?: string }> {
  if (!WORKER_URL) return { success: false, error: 'Cloudflare no está configurado.' };
  if (!VAPID_PUBLIC_KEY) return { success: false, error: 'Falta configurar la llave VAPID pública.' };
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return { success: false, error: 'Este navegador no soporta notificaciones push.' };
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return { success: false, error: 'Permiso de notificaciones denegado.' };
    }

    const registration = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64UrlToUint8Array(VAPID_PUBLIC_KEY),
      });
    }

    const res = await fetch(`${WORKER_URL}/push/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Upload-Key': UPLOAD_KEY },
      body: JSON.stringify(subscription.toJSON()),
    });

    if (!res.ok) return { success: false, error: 'No se pudo guardar la suscripción en Cloudflare.' };
    return { success: true };
  } catch (e: any) {
    console.warn('enablePushNotifications failed:', e);
    return { success: false, error: e?.message || String(e) };
  }
}

export async function sendTestPush(): Promise<boolean> {
  if (!WORKER_URL) return false;
  try {
    const res = await fetch(`${WORKER_URL}/push/test`, {
      method: 'POST',
      headers: { 'X-Upload-Key': UPLOAD_KEY },
    });
    if (!res.ok) return false;
    const data = await res.json();
    return !!data?.success;
  } catch (e) {
    console.warn('sendTestPush failed:', e);
    return false;
  }
}

function base64UrlToUint8Array(base64Url: string): Uint8Array {
  const padding = '='.repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}
