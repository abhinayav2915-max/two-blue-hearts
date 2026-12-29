// Shows each boop as a notification, even when the page is closed.
const API = 'https://kryvujyopmcvwkrbzyxu.supabase.co/functions/v1/psst';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const windows = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });
const store = () => caches.open('psst');
// The page plays the unseen shower whenever it is next looked at, however it was opened.
const keep = async emoji => { try { await (await store()).put('unseen', new Response(JSON.stringify(emoji))) } catch {} };
const read = async key => { try { return await (await (await store()).match(key)).json() } catch { return null } };
// The name you gave them, or else the one they sent with their boop
const nameOf = async room => (await read('names'))?.[room] || (await read('known'))?.[room] || '';
const learn = async (room, from) => { try { await (await store()).put('known', new Response(JSON.stringify({ ...await read('known'), [room]: from }))) } catch {} };

self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json() } catch {}
  const message = d.message || 'A little blue heart for you', at = d.at || Date.now(), emoji = d.emoji || ['💙'], { room, side, id } = d;
  const from = typeof d.from === 'string' ? d.from.slice(0, 24) : '';
  e.waitUntil((async () => {
    await keep(emoji);
    if (room && from) await learn(room, from);
    if (room && side) await (await store()).put('unread', new Response(JSON.stringify({ ...await read('unread'), [room]: side }))).catch(() => {});
    const name = await nameOf(room);
    await self.registration.showNotification(name ? 'Psst from ' + name : 'Psst', {
      body: message, icon: 'icon-192.png', badge: 'badge.png', timestamp: at, tag: 'psst-' + at, vibrate: [60, 40, 60],
      data: { emoji, room, side }, actions: room && side ? [{ action: 'back', title: 'Boop back 💙' }] : []
    });
    for (const c of await windows()) c.postMessage({ message, at, room });
    if (room && side && id) await tell({ do: 'got', room, side, id }); // the sender's "Delivered"
  })());
});

const tell = b => fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).catch(() => {});

// "Boop back" answers without opening anything.
async function boopBack({ room, side }) {
  await tell({ do: 'seen', room, side });
  const name = await nameOf(room);
  let text = "That didn't send. Open Psst and try again.";
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ do: 'boop', room, side, emoji: ['💙'], message: 'Booped you back', from: await read('me') || '' }) });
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
