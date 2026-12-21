// Loaded into the generated service worker (vite.config.ts → workbox.importScripts).
// Shows notifications the backend pushes, even when the app is closed.

self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(data.title || 'Portfolio Dashboard', {
      body: data.message || '',
      icon: '/images/logo-192.png',
      data: { url: data.url || '/notifications' },
    })
  );
});

// Tapping a notification brings the app forward on the Notifications page.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || '/notifications';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => new URL(w.url).origin === self.location.origin);
      if (open) return open.focus().then(() => open.navigate(url));
      return self.clients.openWindow(url);
    })
  );
});
