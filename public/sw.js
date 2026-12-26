/*
 * Offline support for the installed app (Manṭiq al-Fayḍa).
 *
 * What it keeps, and how:
 *  - The site's build files (/_next/static) and fonts: kept on first use, then
 *    served from the phone. They are hashed, so a kept copy is never stale.
 *  - Pages: fetched fresh when there is a connection; the last copy read is
 *    kept and shown when there is none. A page never read shows /offline.
 *  - Data files (/data, /readalong): the kept copy is shown at once and a
 *    fresh one fetched behind it.
 *  - The recordings are NOT kept. They live on another host, they are large,
 *    and saving them is the reader's choice (a later "save lesson" button).
 *
 * Bump VERSION when this file's rules change: old stores are deleted on
 * activation. A new version waits until the reader taps "refresh" in the page
 * (ServiceWorker.tsx sends SKIP_WAITING), so nothing reloads under a listener.
 */
const VERSION = 'v1';
const STATIC = `mf-static-${VERSION}`;
const PAGES = `mf-pages-${VERSION}`;
const DATA = `mf-data-${VERSION}`;
const KEEP = [STATIC, PAGES, DATA];
const PAGE_LIMIT = 80;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(PAGES).then((c) => c.addAll(['/offline'])).catch(() => {}));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('mf-') && !KEEP.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

async function trim(name, max) {
  const c = await caches.open(name);
  const keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}

async function cacheFirst(req) {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) (await caches.open(STATIC)).put(req, res.clone());
  return res;
}

async function networkFirstPage(req) {
  try {
    const res = await fetch(req);
    if (res.ok) {
      const c = await caches.open(PAGES);
      c.put(req, res.clone()).then(() => trim(PAGES, PAGE_LIMIT));
    }
    return res;
  } catch {
    const hit = await caches.match(req, { ignoreSearch: req.mode === 'navigate' });
    if (hit) return hit;
    if (req.mode === 'navigate') return (await caches.match('/offline')) || Response.error();
    return Response.error();
  }
}

async function staleWhileRevalidate(req) {
  const c = await caches.open(DATA);
  const hit = await c.match(req);
  const fresh = fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => null);
  return hit || (await fresh) || Response.error();
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;          // recordings and other hosts: untouched
  if (req.headers.has('range')) return;                     // audio seeking: untouched
  if (url.pathname.startsWith('/api/')) return;             // live endpoints: untouched

  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/type/') || /\.(woff2?|ttf|png|jpg|jpeg|svg|ico|webp)$/.test(url.pathname)) {
    e.respondWith(cacheFirst(req));
  } else if (url.pathname.startsWith('/data/') || url.pathname.startsWith('/readalong/')) {
    e.respondWith(staleWhileRevalidate(req));
  } else if (req.mode === 'navigate' || req.headers.get('RSC') === '1' || url.searchParams.has('_rsc')) {
    e.respondWith(networkFirstPage(req));
  }
});
