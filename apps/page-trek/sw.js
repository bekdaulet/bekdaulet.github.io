// Offline support for the iPhone / browser version. Books are stored the first time they are opened.
const V = 'pagetrek-1';
const SHELL = ['./', 'index.html', 'style.css', 'fonts.css', 'core.js', 'app.js', 'family.js', 'manifest.webmanifest', 'icon-180.png',
  'books/library.json', 'fonts/andika-400-latin.woff2', 'fonts/andika-700-latin.woff2', 'fonts/literata-400-latin.woff2', 'fonts/literata-400i-latin.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pagetrek-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (hit) { if (!/\/(books|fonts)\/.*\d/.test(u.pathname)) e.waitUntil(net.catch(() => {})); else net.catch(() => {}); return hit; }
    return net;
  }));
});
