const CACHE_NAME = 'suiza-portfolio-v1';
const FILES_TO_CACHE = [
  '/',
  '/index.html',
  '/style.css',
  '/manifest.json',
  '/icon-48x48.png',
  '/icon-96x96.png',
  '/icon-192x192.png',
  '/offline.html',
  '/project1/index.html',
  '/project2/index.html'
];

self.addEventListener('install', (evt) => {
  evt.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(FILES_TO_CACHE);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (evt) => {
  evt.waitUntil(
    caches.keys().then((keyList) => {
      return Promise.all(
        keyList.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (evt) => {
  if (evt.request.method !== 'GET') return;

  // navigation requests should try network first, then cache, then offline page
  if (evt.request.mode === 'navigate') {
    evt.respondWith(
      fetch(evt.request)
        .then((networkResponse) => {
          // if server returns error (404/500) treat as failure so we fall back
          if (!networkResponse || networkResponse.status >= 400) {
            throw new Error('Network response not ok');
          }
          // update cache for subsequent offline visits
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(evt.request, networkResponse.clone());
          });
          return networkResponse;
        })
        .catch((err) => {
          console.log('Fetch failed for nav, falling back:', err);
          return caches.match(evt.request).then((resp) => {
            return resp || caches.match('/offline.html');
          });
        })
    );
    return;
  }

  evt.respondWith(
    caches.match(evt.request).then((response) => {
      return response || fetch(evt.request);
    })
  );
});