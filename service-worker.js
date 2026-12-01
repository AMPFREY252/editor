/* =========================================================
   STRATENET DOCS — service-worker.js
   Stratenetcomputing and Digital Media | Tel/WhatsApp: 0773252005
   Offline-first: precaches the app shell, runtime-caches CDNs.
   Bump CACHE_VERSION when you change files.
   ========================================================= */

var CACHE_VERSION = 'stratenet-docs-v4';

var APP_SHELL = [
  'index.html',
  'admin.html',
  'scan.html',
  'editor-document.html',
  'editor-latex.html',
  'editor-markdown.html',
  'editor-code.html',
  'editor-sheet.html',
  'editor-presentation.html',
  'editor-pdf.html',
  'editor-image.html',
  'editor-cv.html',
  'editor-notes.html',
  'editor-form.html',
  'editor-whiteboard.html',
  'css/style.css',
  'js/whatsapp.js',
  'js/storage.js',
  'js/templates.js',
  'js/import.js',
  'js/export.js',
  'js/app.js',
  'js/editor.js',
  'js/paywall.js',
  'js/ai.js',
  'manifest.json',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE_VERSION).then(function (cache) {
      /* Cache files individually so one missing file can't break install */
      return Promise.all(APP_SHELL.map(function (url) {
        return cache.add(new Request(url, { cache: 'reload' })).catch(function () { /* optional */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE_VERSION; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  /* App shell: cache-first, then network */
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (cached) {
      if (cached) return cached;
      return fetch(req).then(function (res) {
        /* Runtime-cache same-origin + allowed CDNs for offline reuse */
        if (res && (new URL(req.url).origin === location.origin ||
          /fonts\.googleapis\.com|fonts\.gstatic\.com|jsdelivr\.net|cdnjs\.cloudflare\.com|unpkg\.com/.test(req.url))) {
          var clone = res.clone();
          caches.open(CACHE_VERSION).then(function (cache) { cache.put(req, clone); });
        }
        return res;
      }).catch(function () {
        /* Offline fallback for navigations */
        if (req.mode === 'navigate') return caches.match('index.html');
        return Response.error();
      });
    })
  );
});
