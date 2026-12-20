/* Growth Hub service worker — offline app shell caching.
 * Static assets (fonts, icons, vendor theme) use cache-first.
 * HTML & app scripts use network-first so updates land immediately when online.
 */
const CACHE = 'growth-hub-v3';
const PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './assets/css/style.css',
  './assets/js/core.js',
  './assets/js/timer.js',
  './assets/js/insights.js',
  './assets/js/roadmap.js',
  './assets/js/views.js',
  './assets/js/app.js',
  './assets/js/cloud.js',
  './assets/js/firebase-init.js',
  './assets/vendor/soft-glass/soft-glass.css',
  './assets/vendor/soft-glass/soft-glass.js',
  './assets/vendor/soft-glass/vendor/fontawesome/css/fontawesome.min.css',
  './assets/vendor/soft-glass/vendor/fontawesome/css/solid.min.css',
  './assets/icons/favicon.svg',
  './assets/icons/favicon-32.png',
  './assets/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isStaticAsset =
    /\.(?:woff2?|png|svg|ico)$/i.test(url.pathname) || url.pathname.includes('/vendor/');

  if (isStaticAsset) {
    event.respondWith(
      caches.match(req).then(
        (cached) =>
          cached ||
          fetch(req).then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          })
      )
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});
