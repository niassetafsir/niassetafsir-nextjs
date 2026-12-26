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
 *  - Recordings: kept only when the reader taps "Save recording for offline"
 *    on a lesson (SaveLessonAudio.tsx), and then only that lesson's stretch of
 *    the sūra's file. The player's range requests are answered from it here;
 *    anything outside a saved stretch goes to the network as before.
 *
 * Bump VERSION when this file's rules change: old stores are deleted on
 * activation. A new version waits until the reader taps "refresh" in the page
 * (ServiceWorker.tsx sends SKIP_WAITING), so nothing reloads under a listener.
 */
const VERSION = 'v2';
const STATIC = `mf-static-${VERSION}`;
const PAGES = `mf-pages-${VERSION}`;
const DATA = `mf-data-${VERSION}`;
const AUDIO = 'mf-audio-v1';            // written by SaveLessonAudio.tsx; never deleted on activation
const AUDIO_INDEX = '/__audio/index';
const KEEP = [STATIC, PAGES, DATA, AUDIO];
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

// A saved recording: answer a byte range from the stretch that holds it.
async function savedAudio(req, url) {
  const c = await caches.open(AUDIO);
  const ixr = await c.match(AUDIO_INDEX);
  const ix = ixr ? await ixr.json() : {};
  const e = ix[url];
  if (!e) return fetch(req);
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || 'bytes=0-');
  const a = Number(m[1] || 0);
  const seg = e.segs.find((s) => a >= s[0] && a < s[1]);
  if (!seg) return fetch(req);
  const hit = await c.match(seg[2]);
  if (!hit) return fetch(req);
  const buf = await hit.arrayBuffer();
  const want = m[2] ? Number(m[2]) + 1 : seg[1];
  const b = Math.min(want, seg[1]);
  const body = buf.slice(a - seg[0], b - seg[0]);
  return new Response(body, {
    status: 206,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Content-Range': `bytes ${a}-${b - 1}/${e.total}`,
      'Content-Length': String(body.byteLength),
      'Accept-Ranges': 'bytes',
    },
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'utfs.io') { e.respondWith(savedAudio(req, req.url)); return; }
  if (url.origin !== self.location.origin) return;          // recordings and other hosts: untouched
  if (url.pathname === '/app' || url.pathname.startsWith('/app/')) return; // the phone app has its own worker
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
