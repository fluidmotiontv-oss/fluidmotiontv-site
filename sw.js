const CACHE_NAME = 'dragon9-pwa-v3.2';
const PRECACHE_ASSETS = [
  './manifest.webmanifest',
  './assets/aetheria-icon.svg',
  './js/three.min.js',
  './books/aetheria_ferns_collection.aeth',
  './packs/xmas_kit_3_manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        PRECACHE_ASSETS.map((url) =>
          fetch(url).then((res) => (res && res.ok && !res.redirected ? cache.put(url, res) : null)).catch(() => null)
        )
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Never intercept online page navigations so Cloudflare Pages 307/308 pretty-URL
  // redirects work natively; only serve cached HTML fallback if the network fails offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() => caches.match(req).then((hit) => hit || caches.match('./aeth_player.html')))
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && !res.redirected && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
