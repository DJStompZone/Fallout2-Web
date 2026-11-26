/** @type {string} */
const CACHE_NAME = 'fallout2-web-cache-v5';

/** @type {string[]} */
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './style.css',
  './auth-gate.js',
  './main.js',
  './touch-controls.js',
  './manifest.json',
  './fallout2-ce.js',
  './fallout2-ce.wasm'
];

/**
 * Determine whether a request URL points to large DAT assets managed by IndexedDB.
 *
 * @param {string} url - Request URL string.
 * @returns {boolean} True when the URL should bypass the Service Worker Cache API.
 */
function isDatAssetUrl(url) {
  const lower = url.toLowerCase();
  return lower.includes('/dat/') || lower.endsWith('.dat') || /\.part\d+$/.test(lower);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS_TO_CACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
          return undefined;
        })
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (isDatAssetUrl(event.request.url)) return;

  event.respondWith(
    caches.match(event.request)
      .then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(event.request).then((networkResponse) => {
          if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
            return networkResponse;
          }
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
          return networkResponse;
        });
      })
  );
});
