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

// Tapping a notification opens the page it is about. App pages reuse the open
// app window; a news article opens in the browser so the app stays where it was.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/notifications', self.location.origin);
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const app =
        url.origin === self.location.origin && windows.find((w) => new URL(w.url).origin === self.location.origin);
      if (app) return app.focus().then(() => app.navigate(url.href));
      return self.clients.openWindow(url.href);
    })
  );
});
