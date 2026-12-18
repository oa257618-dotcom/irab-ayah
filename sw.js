/* إعراب آية — service worker
   الهدف: الموقع يبقى قابل للتثبيت كتطبيق حقيقي على الأندرويد،
   ويفتح بسرعة من الكاش لو النت قطع. مش بيعرض أي محتوى قديم عن غير قصد:
   الصفحة نفسها بتتجاب من الشبكة الأول. */

var CACHE = 'irab-ayah-v14';

var CORE = [
  './',
  './index.html',
  './assets/css/style.css',
  './assets/js/main.js',
  './site.webmanifest',
  './assets/img/icon-192.png',
  './assets/img/icon-512.png',
  './assets/img/maskable-192.png',
  './assets/img/maskable-512.png',
  './assets/img/apple-touch-icon.png',
  './assets/img/favicon-32x32.png',
  './assets/img/ornament.svg',
  './assets/fonts/amiri-arabic-700.woff2',
  './assets/fonts/amiri-arabic-400.woff2',
  './assets/fonts/cairo-arabic.woff2'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(CORE); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (k) {
          return k === CACHE ? null : caches.delete(k);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* الفيديو مش بيتخزن في الكاش */
  if (/\.(mp4|webm|m4v|mov)$/i.test(url.pathname)) return;

  /* ملفات XML (RSS) بتتجاب من الشبكة على طول عشان الحلقات الجديدة تبان */
  if (/\.xml$/i.test(url.pathname)) return;

  /* الصفحة: الشبكة الأول، والكاش لو النت وقع */
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (r) {
          return r || caches.match('./');
        });
      })
    );
    return;
  }

  /* الملفات الثابتة: الكاش الأول مع تحديث في الخلفية */
  event.respondWith(
    caches.match(req).then(function (cached) {
      var fromNetwork = fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return cached; });
      return cached || fromNetwork;
    })
  );
});
