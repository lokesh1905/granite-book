/* Granite Book offline cache (v3: local first).
   The page, its config and icons are served from the cache at once, so the app opens without waiting for the internet.
   A fresh copy is fetched quietly in the background and used the next time (the app also shows its green "New version" banner).
   Server calls (POST) and the version check (?_=) always go to the network. */
const CACHE = 'granite-book-v3';
const FILES = ['./', 'index.html', 'sync-config.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f =>
    fetch(new Request(f, {cache: 'reload'})).then(r => r.ok ? c.put(f, r) : 0).catch(() => 0)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.searchParams.has('_')) return;
  const key = u.origin + u.pathname;
  e.respondWith(caches.match(key).then(hit => {
    const net = fetch(key, {cache: 'no-cache'}).then(res => {
      if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(key, cp)); }
      return res;
    });
    if (hit) { e.waitUntil(net.catch(() => 0)); return hit; }
    return net.catch(() => caches.match(new URL('index.html', self.registration.scope).href));
  }));
});
