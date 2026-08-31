// Service worker for appointment push notifications.
// The push messages sent by the Cloudflare Worker carry no payload (to avoid
// needing payload encryption), so a single generic notification covers both
// triggers: a brand-new booking just came in, or an existing one starts in ~2 hours.
self.addEventListener('push', (event) => {
  const title = 'Carlita Nails';
  const options = {
    body: 'Tienes actividad nueva en tu Agenda. Toca para revisar el Panel.',
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    tag: 'carlita-nails-notification',
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow('/#panel');
    })
  );
});
