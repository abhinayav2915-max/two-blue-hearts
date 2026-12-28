// Shows each boop as a notification, even when the page is closed.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const windows = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });
// The page plays the unseen shower whenever it is next looked at, however it was opened.
const keep = async emoji => { try { await (await caches.open('psst')).put('unseen', new Response(JSON.stringify(emoji))) } catch {} };
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json() } catch {}
  const message = d.message || 'A little blue heart for you', at = d.at || Date.now(), emoji = d.emoji || ['💙'];
  e.waitUntil((async () => {
    await keep(emoji);
    await self.registration.showNotification('Psst', { body: message, icon: 'icon-192.png', badge: 'badge.png', timestamp: at, tag: 'psst-' + at, vibrate: [60, 40, 60], data: { emoji } });
    for (const c of await windows()) c.postMessage({ message, at });
  })());
});
// Tapping the notification opens the page and starts the shower.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const emoji = e.notification.data?.emoji || ['💙'];
  e.waitUntil((async () => {
    await keep(emoji);
    for (const w of await windows()) {
      try { await w.focus(); w.postMessage({}); return } catch {}
    }
    await self.clients.openWindow(self.registration.scope + '?shower=' + encodeURIComponent(JSON.stringify(emoji)));
  })());
});
