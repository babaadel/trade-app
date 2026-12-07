/* Offline-first shell: the app opens instantly from the device cache with no network (or a very weak one),
   and refreshes itself in the background when a connection exists. */
const CACHE = 'tijara-v4';
const SHELL = ['./', './index.html', './manifest.json', './firebase-config.js', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
async function say(msg){ const cs = await self.clients.matchAll({type: 'window'}); cs.forEach(c => c.postMessage(msg)); }
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;
  const page = r.mode === 'navigate' || /\/(index\.html)?$/.test(u.pathname);
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(r, {ignoreSearch: true});
    const old = page && hit ? hit.clone() : null;   /* cloned now: the body of hit is about to be streamed to the page */
    const fresh = fetch(r.url, {cache: 'no-cache'}).then(   /* always revalidate with the server, ignoring the browser's HTTP cache */async res => {
      if (res && res.ok) {
        let changed = false;
        if (old) { try { changed = (await old.text()) !== (await res.clone().text()); } catch (x) {} }
        await c.put(r, res.clone());
        if (changed) { await new Promise(ok => setTimeout(ok, 1500)); say({t: 'updated'}); }   /* give the page time to start listening */
      }
      return res;
    });
    if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
    try { return await fresh; } catch (x) { return (await c.match('./index.html')) || Response.error(); }
  })());
});
