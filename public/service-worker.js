/* Simple PWA service worker with:
 * - static asset caching (app shell)
 * - background queue for offline signalement submissions (POST /api/signalements)
 * - retry on connectivity via sync or next startup
 */

const CACHE_VERSION = 'v1';
const STATIC_CACHE = `static-${CACHE_VERSION}`;
const API_CACHE = `api-${CACHE_VERSION}`;
const QUEUE_STORE = 'signalements-queue';

const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.ico',
  '/logooncf.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => ![STATIC_CACHE].includes(k)).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// IndexedDB helpers
function idbOpen() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('oncf-sw-db', 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        db.createObjectStore(QUEUE_STORE, { keyPath: 'id', autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function queueRequest(record) {
  const db = await idbOpen();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(QUEUE_STORE, 'readwrite');
    tx.objectStore(QUEUE_STORE).add(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function flushQueue() {
  const db = await idbOpen();
  const tx = db.transaction(QUEUE_STORE, 'readwrite');
  const store = tx.objectStore(QUEUE_STORE);
  const all = await new Promise((resolve) => {
    const out = [];
    store.openCursor().onsuccess = (e) => {
      const cursor = e.target.result;
      if (cursor) { out.push({ key: cursor.key, value: cursor.value }); cursor.continue(); }
      else resolve(out);
    };
  });

  for (const item of all) {
    try {
      const res = await fetch(item.value.url, item.value.init);
      if (res && res.ok) {
        store.delete(item.key);
      }
    } catch (e) {
      // still offline; keep in queue
    }
  }
  await new Promise((r) => (tx.oncomplete = r));
}

// Network strategy
self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method === 'GET') {
    const url = new URL(request.url);

    // Runtime cache for API GETs (stale-while-revalidate)
    if (url.pathname.startsWith('/api/')) {
      event.respondWith(
        (async () => {
          const cache = await caches.open(API_CACHE);
          try {
            const networkResp = await fetch(request);
            cache.put(request, networkResp.clone());
            return networkResp;
          } catch (e) {
            const cached = await cache.match(request);
            if (cached) return cached;
            // Safe JSON fallbacks by endpoint shape
            if (url.pathname.endsWith('/api/statistiques')) {
              return new Response(
                JSON.stringify({ signalementsTotal: 0, resolus: 0, enAttente: 0, critiques: 0, repartitionParType: {} }),
                { headers: { 'Content-Type': 'application/json' }, status: 200 }
              );
            }
            return new Response('[]', { headers: { 'Content-Type': 'application/json' }, status: 200 });
          }
        })()
      );
      return;
    }

    // Cache-first for static files (same-origin assets)
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((resp) => {
            if (url.origin === location.origin) {
              const copy = resp.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
            }
            return resp;
          })
          .catch(() => caches.match('/index.html'));
      })
    );
    return;
  }

  // Offline queue for POST /api/signalements
  if (request.method === 'POST' && /\/api\/signalements$/.test(new URL(request.url).pathname)) {
    event.respondWith(
      (async () => {
        try {
          return await fetch(request.clone());
        } catch (e) {
          // likely offline → queue and return synthetic response
          const body = await request.clone().blob();
          const headers = {};
          request.headers.forEach((v, k) => (headers[k] = v));
          await queueRequest({ url: request.url, init: { method: 'POST', headers, body } });
          return new Response(JSON.stringify({ queued: true, message: 'Signalement enregistré hors ligne. Il sera synchronisé.' }), {
            headers: { 'Content-Type': 'application/json' },
            status: 202,
          });
        }
      })()
    );
  }
});

// Background sync if supported
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-signalements') {
    event.waitUntil(flushQueue());
  }
});

self.addEventListener('online', () => {
  flushQueue();
});

self.addEventListener('message', (e) => {
  if (e.data === 'flushQueue') flushQueue();
});


