// Shows each boop as a notification, even when the page is closed.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json() } catch {}
  const message = d.message || 'A little blue heart for you', at = d.at || Date.now();
  e.waitUntil((async () => {
    await self.registration.showNotification('Psst', { body: message, icon: 'icon-192.png', badge: 'badge.png', timestamp: at, tag: 'psst-' + at, vibrate: [60, 40, 60] });
    for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage({ message, at });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window' });
    if (open[0]) return open[0].focus();
    return self.clients.openWindow(self.registration.scope);
  })());
});
