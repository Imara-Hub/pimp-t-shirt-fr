/*
 * Pimp POS service worker. Kept small on purpose:
 * - the built files under /_next/static/ (their names change with every build) and the icons are kept for speed;
 * - pages are always fetched fresh, and when there is no internet the offline page is shown instead;
 * - /graphql and anything that is not a GET pass straight through: sales, stock and money are never cached.
 * The page registers /sw.js?v=<build>, so each new build installs a new worker and the app offers "Update".
 */
const VERSION = new URL(self.location.href).searchParams.get('v') || 'dev';
const CACHE = `pimp-${VERSION}`;
const OFFLINE_PAGE = '/offline.html';
const KEPT = [OFFLINE_PAGE, '/logo.png', '/icon-192.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(KEPT)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith('pimp-') && name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

// The page asks for this when the cashier presses "Update".
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

function isStatic(url) {
  return url.pathname.startsWith('/_next/static/') || /^\/(icon|apple-icon|logo)[\w-]*\.png$/.test(url.pathname);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/graphql')) return;

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_PAGE)));
    return;
  }
  if (isStatic(url)) {
    event.respondWith(
      caches.match(request).then(
        (kept) =>
          kept ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              void caches.open(CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          }),
      ),
    );
  }
});
