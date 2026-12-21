// Offline-Cache: beim ersten Laden alles Nötige ablegen, danach zuerst aus dem Cache liefern und im Hintergrund auffrischen.
// Bei jeder Veröffentlichung CACHE hochzählen.
const CACHE = 'reaver-v9';
const CORE = ['./', './index.html', './manifest.webmanifest', './favicon.png', './logo.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-180.png', './icons/maskable-512.png', './assets/gen/meta.json', './assets/gen/atlas.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(CORE);
    try {
      // every file in dist/assets (list written at build time by vite.config.ts), incl. atlas pages and the bake worker
      const list = await (await fetch('./precache.json', { cache: 'no-store' })).json();
      await c.addAll(list);
      const html = await (await fetch('./index.html')).text();
      await c.addAll([...html.matchAll(/(?:src|href)="(\.?\/assets\/[^"]+)"/g)].map((m) => m[1]));
    } catch { /* weiter ohne */ }
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // the start page comes fresh from the network (its scripts carry hashed names that change with every release);
  // the cache answers only when the network fails or takes longer than 4 s
  if (req.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then(async (c) => {
      const net = fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; });
      const hit = await c.match(req, { ignoreSearch: true }) || await c.match('./index.html');
      if (!hit) return net;
      return Promise.race([net.then((res) => (res.ok ? res : hit), () => hit), new Promise((r) => setTimeout(() => r(hit), 4000))]);
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || (await net) || Response.error();
  }));
});
