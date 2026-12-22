/* Growth Hub service worker: lets the app open without internet.
   - App files (pages, scripts, styles): network first, so updates arrive as soon as you are online.
     The saved copy is used when you are offline.
   - Theme, fonts and icons (assets/vendor, assets/icons): saved copy first, they rarely change.
   - It never touches other sites (Firebase, Google) and never touches anything except GET requests.
   Change VERSION when you deploy, so old saved copies are removed. */
const VERSION = 'v1.5.3';
const CACHE = 'growth-hub-' + VERSION;
const SHELL = [
  'index.html',
  'login.html',
  'manifest.webmanifest',
  'assets/css/style.css',
  'assets/js/firebase-init.js',
  'assets/js/core.js',
  'assets/js/data.js',
  'assets/js/sync.js',
  'assets/js/dash.js',
  'assets/js/study.js',
  'assets/js/timer.js',
  'assets/js/insights.js',
  'assets/js/account.js',
  'assets/js/profile.js',
  'assets/js/tracker.js',
  'assets/js/export.js',
  'assets/js/actions.js',
  'assets/js/app.js',
  'assets/js/path.js',
  'assets/js/path-import.js',
  'assets/templates/learning-path-template.md',
  'assets/templates/learning-path-template.json',
  'assets/js/admin.js',
  'assets/js/cloud.js',
  'assets/js/login.js',
  'config/firebase-config.js',
  'assets/icons/favicon.svg',
  'assets/icons/icon-192.png',
  'assets/vendor/soft-glass/soft-glass.css',
  'assets/vendor/soft-glass/soft-glass.js',
  'assets/vendor/soft-glass/vendor/fontawesome/css/fontawesome.min.css',
  'assets/vendor/soft-glass/vendor/fontawesome/css/solid.min.css'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(keys.filter(k => k.startsWith('growth-hub-') && k !== CACHE).map(k => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

const rarelyChanges = path => /\/assets\/(vendor|icons)\//.test(path);

function store(request, response) {
  if (response && response.ok) {
    const copy = response.clone();
    caches.open(CACHE).then(c => c.put(request, copy));
  }
  return response;
}

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const url = new URL(r.url);
  if (url.origin !== self.location.origin) return;
  if (rarelyChanges(url.pathname)) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => store(r, res))));
    return;
  }
  /* ask the server if the file changed, so the browser's own cache cannot mix old and new files */
  e.respondWith(
    (r.mode === 'navigate' ? fetch(r) : fetch(r, { cache: 'no-cache' }))
      .then(res => store(r, res))
      .catch(() =>
        caches.match(r).then(hit => hit || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))
      )
  );
});
