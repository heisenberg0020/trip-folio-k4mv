const scope = self.registration.scope;
const shell = new URL('trip.html', scope).href;
const launcher = new URL('unlock.js?v=offline5', scope).href;
const map = new URL('map-r5.bin', scope).href;
const cacheName = 'trip-folio-k4mv-offline-v5';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([shell, launcher].map(url => new Request(url, {cache:'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await Promise.all(['trip-folio-k4mv-offline-v1', 'trip-folio-k4mv-offline-v2', 'trip-folio-k4mv-offline-v3', 'trip-folio-k4mv-offline-v4'].map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const entry = request.mode === 'navigate' &&
    [scope, new URL('index.html', scope).href, new URL('open.html', scope).href, new URL('day29.html', scope).href, shell].includes(url.origin + url.pathname);
  const key = entry ? shell : url.href;
  if (![shell, launcher, map].includes(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(key)) || fetch(request);
  })());
});
