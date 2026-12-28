// The people you boop. The names you give them stay on this device. Your own name goes along with your boops.
const Psst = {
  make() {
    return { code: 'heart-' + [...crypto.getRandomValues(new Uint8Array(16))].map(b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join(''), side: 1, name: '', auto: true };
  },
  load() {
    let s = null; try { s = JSON.parse(localStorage.psst) } catch {}
    if (s?.code) s = { people: [{ code: s.code, side: s.side, name: '' }], cur: s.code, emoji: s.emoji, extra: s.extra, off: s.off }; // from the one-person version
    return Array.isArray(s?.people) ? s : { people: [], cur: null };
  },
  save(s) {
    try { localStorage.psst = JSON.stringify(s) } catch {}
    // The notification helper can't read localStorage, so it gets the names from here
    if ('caches' in window) caches.open('psst').then(c => c.put('names', new Response(JSON.stringify(Object.fromEntries(s.people.map(p => [p.code, p.name])))))).then(() => caches.open('psst')).then(c => c.put('me', new Response(JSON.stringify(s.mine || '')))).catch(() => {});
  },
  // Names people sent along with their boops, for anyone you haven't named yourself
  async learn(s) {
    try {
      const r = await (await caches.open('psst')).match('known'); if (!r) return false;
      const known = await r.json(); let changed = false;
      for (const p of s.people) if (!p.name && known[p.code]) { p.name = known[p.code]; delete p.auto; changed = true }
      if (changed) this.save(s);
      return changed;
    } catch { return false }
  },
  label(s, p) { return p.name || (s.people.length > 1 ? 'Friend ' + (s.people.indexOf(p) + 1) : 'Them') }
};
