// Keeps the browser version working without internet.
const V = 'oceancoach-1', ALL = ['./', 'index.html', 'style.css', 'data.js', 'core.js', 'figure.js', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'fonts/unbounded-latin.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(ALL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('oceancoach-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(caches.open(V).then(async c => { const hit = await c.match(e.request, { ignoreSearch: true }), net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }); if (hit) { e.waitUntil(net.catch(() => {})); return hit; } return net; })); });
