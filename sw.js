/* Fluid Motion TV — Cloud-First Ultra-Fluid Service Worker (Zero External Dependencies) */
const CACHE_NAME = 'fmtv-cloud-v11';
const CORE_SHELL = [
  './',
  './index.html',
  './ice-plant-aoi.html',
  './sovereign-vault.html',
  './living-library-3d.html',
  './fluid-motion-future-3d.html',
  './super-puff-avatar.html',
  './constellation.html',
  './science-mountain.html',
  './super-puff-stage.html',
  './holo-cinema.html',
  './infinity-flow.html',
  './webgl.html',
  './aetheria.html',
  './deniro9.html',
  './xmas-packs.html',
  './thank-you.html',
  './wwdws-radio.html',
  './flowtouch-14-zone.html',
  './stratamesh-snapshot.json',
  './ledger-snapshot.json',
  './constellation-public.json',
  './youtube-holo-assets.json',
  './js/three.module.js',
  './js/super-puff-companion.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(CORE_SHELL.map((u) => cache.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Stale-while-revalidate for heavy static 3D & audio assets
  if (url.pathname.endsWith('.js') || url.pathname.endsWith('.mp3') || url.pathname.endsWith('.png') || url.pathname.endsWith('.jpg')) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const net = fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        }).catch(() => cached);
        return cached || net;
      })
    );
    return;
  }

  // Network-first for HTML & JSON snapshots so updates land immediately, with instant offline fallback
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((c) => c || caches.match('./index.html')))
  );
});
