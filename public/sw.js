// Service worker for appointment reminder push notifications.
// The push messages sent by the Cloudflare Worker carry no payload (to avoid
// needing payload encryption), so we just show a fixed, friendly notification.

self.addEventListener('push', (event) => {
  const title = 'Carlita Nails';
  const options = {
    body: 'Tienes una cita en aproximadamente 2 horas. ¡No lo olvides!',
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    tag: 'appointment-reminder',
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
      if (self.clients.openWindow) return self.clients.openWindow('/#admin');
    })
  );
});
