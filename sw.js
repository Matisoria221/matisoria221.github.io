// Service worker DAM: hace que la app funcione sin internet.
// Cada vez que subas cambios, aumentá el número de versión (dam-v4, dam-v5...).
const CACHE = 'dam-v3';
const ARCHIVOS = [
  './',
  './index.html',
  './presupuestos.html',
  './materiales.html',
  './comun.css',
  './comun.js',
  './logo.js',
  './jspdf.umd.min.js',
  './manifest.json',
  './logo.png',
  './colibri.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(claves => Promise.all(claves.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Responde rápido desde el teléfono y, si hay internet, actualiza en segundo plano.
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE).then(cache =>
      cache.match(req, { ignoreSearch: true }).then(enCache => {
        const deRed = fetch(req).then(resp => {
          if (resp && resp.ok) cache.put(req, resp.clone());
          return resp;
        }).catch(() => enCache);
        return enCache || deRed;
      })
    )
  );
});
