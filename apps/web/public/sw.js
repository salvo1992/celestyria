/* CELESTYRIA service worker — conservative caching for the public catalogue only.
   Authenticated pages, API responses and private files are never cached. */

const VERSION = 'celestyria-v1';
const SHELL = `${VERSION}-shell`;
const PUBLIC_PAGES = `${VERSION}-pages`;
const OFFLINE_URL = '/offline';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((cache) =>
        cache.addAll([
          OFFLINE_URL,
          '/brand/logo-celestyria.svg',
          '/brand/favicon.svg',
          '/icons/icon-192.png',
          '/icons/icon-512.png',
        ]),
      )
      .then(() => self.skipWaiting())
      .catch(() => undefined),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

function isCacheablePage(url) {
  if (url.origin !== self.location.origin) return false;
  const path = url.pathname;
  if (path.startsWith('/api') || path.startsWith('/admin')) return false;
  if (path.startsWith('/account') || path.startsWith('/login') || path.startsWith('/register')) return false;
  if (path.startsWith('/_next/')) return false;
  if (/\.(jpg|jpeg|png|webp|avif)$/i.test(path)) return false;
  return true;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (request.mode === 'navigate' && isCacheablePage(url)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(PUBLIC_PAGES).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          const offline = await caches.match(OFFLINE_URL);
          return offline ?? Response.error();
        }),
    );
    return;
  }

  if (url.origin === self.location.origin && url.pathname.startsWith('/media/')) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ??
          fetch(request).then((response) => {
            const copy = response.clone();
            caches.open(PUBLIC_PAGES).then((cache) => cache.put(request, copy));
            return response;
          }),
      ),
    );
  }
});

self.addEventListener('message', (event) => {
  if (event.data === 'clear-private-cache') {
    caches.delete(PUBLIC_PAGES);
  }
});
