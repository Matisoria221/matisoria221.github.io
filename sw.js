// Service worker DAM: hace que la app funcione sin internet.
// Cada vez que subas cambios, aumentá el número de versión (dam-v6, dam-v7...).
const CACHE = 'dam-v5';
const ARCHIVOS = [
  './',
  './index.html',
  './presupuestos.html',
  './materiales.html',
  './comun.css',
  './comun.js',
  './firebase-bundle.js',
  './firebase-config.js',
  './nube.js',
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

// Primero intenta traer la versión nueva de internet (así los cambios llegan enseguida).
// Si no hay conexión o tarda más de 3 segundos, usa la copia guardada en el teléfono.
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE).then(cache => {
      const deRed = fetch(req).then(resp => {
        if (resp && resp.ok) cache.put(req, resp.clone());
        return resp;
      });
      const deCache = () => cache.match(req, { ignoreSearch: true });
      const plazo = new Promise(resolve => setTimeout(resolve, 3000));
      return Promise.race([deRed, plazo.then(deCache)])
        .then(r => r || deRed)
        .catch(() => deCache().then(r => r || deRed));
    })
  );
});
