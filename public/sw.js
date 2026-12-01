/* NMB : la page et version.json viennent toujours du réseau (jamais d'un vieux cache) ;
   le reste aussi, avec le cache seulement en secours hors ligne. */
const CACHE = 'nmb-v4';
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const fresh = req.mode === 'navigate' || req.url.endsWith('.html') || req.url.endsWith('/') || req.url.includes('version.json') || req.url.endsWith('sw.js');
  e.respondWith(
    fetch(fresh ? new Request(req, { cache: 'no-store' }) : req).then(res => {
      if (res.ok && !req.url.includes('version.json')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('./')))
  );
});
