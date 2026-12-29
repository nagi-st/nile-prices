/* Price List — service worker
   الأبليكيشن يشتغل أوفلاين بالكامل: الصفحة والخطوط والبيانات محفوظة محلياً. */

const VERSION = 'pricelist-v32';
const SHELL = [
  './',
  'index.html',
  'app.css',
  'app.js',
  'catalog.json',
  'library.json',
  'manifest.webmanifest',
  'assets/seal-header.png',
  'assets/fav-16.png',
  'assets/fav-32.png',
  'assets/fav-48.png',
  'assets/favicon.ico',
  'assets/icon-180.png',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/fonts.css',
  'assets/fonts/plex-arabic-400.woff2',
  'assets/fonts/plex-arabic-600.woff2',
  'assets/fonts/plex-latin-400.woff2',
  'assets/fonts/plex-latin-600.woff2',
  'assets/fonts/cairo-arabic-400.woff2',
  'assets/fonts/cairo-latin-400.woff2'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION)
    .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // ملف الأسعار: الشبكة الأول، ولو مقطوع نرجع للكاش بهدوء
  if (url.pathname.endsWith('prices.json') || url.pathname.endsWith('catalog.json') || url.pathname.endsWith('library.json')) {
    e.respondWith(
      fetch(req).then((r) => {
        const copy = r.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
        return r;
      }).catch(() => caches.match(req))
    );
    return;
  }

  // باقي الملفات: الكاش الأول (سرعة + أوفلاين)
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((r) => {
      if (r.ok && url.origin === location.origin) {
        const copy = r.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
      }
      return r;
    }).catch(() => caches.match('index.html')))
  );
});
