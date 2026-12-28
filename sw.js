// Shows each boop as a notification, even when the page is closed.
const API = 'https://kryvujyopmcvwkrbzyxu.supabase.co/functions/v1/psst';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const windows = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });
const store = () => caches.open('psst');
// The page plays the unseen shower whenever it is next looked at, however it was opened.
const keep = async emoji => { try { await (await store()).put('unseen', new Response(JSON.stringify(emoji))) } catch {} };
const nameOf = async room => { try { return (await (await (await store()).match('names')).json())[room] || '' } catch { return '' } };

self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json() } catch {}
  const message = d.message || 'A little blue heart for you', at = d.at || Date.now(), emoji = d.emoji || ['💙'], { room, side } = d;
  e.waitUntil((async () => {
    await keep(emoji);
    const name = await nameOf(room);
    await self.registration.showNotification(name ? 'Psst from ' + name : 'Psst', {
      body: message, icon: 'icon-192.png', badge: 'badge.png', timestamp: at, tag: 'psst-' + at, vibrate: [60, 40, 60],
      data: { emoji, room, side }, actions: room && side ? [{ action: 'back', title: 'Boop back 💙' }] : []
    });
    for (const c of await windows()) c.postMessage({ message, at, room });
  })());
});

// "Boop back" answers without opening anything.
async function boopBack({ room, side }) {
  const name = await nameOf(room);
  let text = "That didn't send. Open Psst and try again.";
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ do: 'boop', room, side, emoji: ['💙'], message: 'Booped you back' }) });
    const d = await r.json();
    if (r.status === 429) text = 'Too many hearts at once. Wait a little and try again.';
    else if (d.sent) text = 'Booped back 💙';
    else if (r.ok && !d.ready) text = "They haven't turned on notifications yet, so it couldn't reach them.";
  } catch {}
  const tag = 'back-' + room;
  await self.registration.showNotification(name || 'Psst', { body: text, icon: 'icon-192.png', badge: 'badge.png', tag, silent: true, data: { quiet: true } });
  if (text.startsWith('Booped')) {
    await new Promise(r => setTimeout(r, 3000));
    for (const n of await self.registration.getNotifications({ tag })) n.close();
  }
}

// Tapping the notification itself opens the page on that person and starts the shower.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const d = e.notification.data || {}, emoji = d.emoji || ['💙'];
  if (e.action === 'back') return e.waitUntil(boopBack(d));
  e.waitUntil((async () => {
    if (!d.quiet) await keep(emoji);
    for (const w of await windows()) {
      try { await w.focus(); w.postMessage({ open: d.room }); return } catch {}
    }
    const q = new URLSearchParams(); if (d.room) q.set('who', d.room); if (!d.quiet) q.set('shower', JSON.stringify(emoji));
    await self.clients.openWindow(self.registration.scope + '?' + q);
  })());
});
