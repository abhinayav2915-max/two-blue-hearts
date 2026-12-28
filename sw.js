// Shows each boop as a notification, even when the page is closed.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const windows = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json() } catch {}
  const message = d.message || 'A little blue heart for you', at = d.at || Date.now(), emoji = d.emoji || ['💙'];
  e.waitUntil((async () => {
    await self.registration.showNotification('Psst', { body: message, icon: 'icon-192.png', badge: 'badge.png', timestamp: at, tag: 'psst-' + at, vibrate: [60, 40, 60], data: { emoji } });
    for (const c of await windows()) c.postMessage({ message, at, emoji });
  })());
});
// Tapping the notification opens the page and starts the shower.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const emoji = e.notification.data?.emoji || ['💙'];
  e.waitUntil((async () => {
    const [w] = await windows();
    if (w) { await w.focus().catch(() => {}); return w.postMessage({ emoji }); }
    return self.clients.openWindow(self.registration.scope + '?shower=' + encodeURIComponent(JSON.stringify(emoji)));
  })());
});
