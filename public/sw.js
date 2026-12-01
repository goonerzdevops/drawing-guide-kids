const CACHE_NAME = 'drawing-guide-kids-v2';
const PRECACHE_URLS = ['/', '/index.html', '/manifest.webmanifest', '/icon.png', '/favicon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for HTML/dev freshness, cache fallback when offline
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res.ok && !url.pathname.startsWith('/@')) {
          const copy = res.clone();
          void caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request).then((cached) => cached ?? caches.match('/index.html')))
  );
});
