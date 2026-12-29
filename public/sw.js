/**
 * Archive Explorer — Service Worker
 * Multi-cache LRU (≤50 MiB per cache, ≤200 MiB total), stale-while-revalidate for IA API,
 */
const CACHE_VERSION = 'v20';
const CACHE_SHELL = `ia-explorer-shell-${CACHE_VERSION}`;
const CACHE_API = `ia-explorer-api-${CACHE_VERSION}`;
const CACHE_IMAGES = `ia-explorer-images-${CACHE_VERSION}`;
const CACHE_STATIC = `ia-explorer-static-${CACHE_VERSION}`;
// Keep cache ownership aligned with the recovery action in utils/pwaReset.ts.
const APP_CACHE_NAME =
  /^(?:ia-explorer-(?:shell|api|images|static)|internet-archive-explorer)-v\d+$/;
const API_HOSTNAMES = new Set(['archive.org', 'www.archive.org', 'web.archive.org']);
const IMAGE_HOSTNAMES = new Set(['archive.org', 'www.archive.org']);
/** Default for navigation, images, static assets */
const NETWORK_TIMEOUT_MS = 15000;
/** IA advancedsearch/metadata/CDX can exceed 15s under load; must exceed shell timeout so SW does not return 503 before the origin responds */
const API_NETWORK_TIMEOUT_MS = 30000;

const MAX_PER_CACHE_BYTES = 50 * 1024 * 1024;
const MAX_TOTAL_BYTES = 200 * 1024 * 1024;

const BASE_PATH = new URL(self.registration.scope).pathname;

const APP_SHELL_URLS = [BASE_PATH, `${BASE_PATH}index.html`];

/** App shell only. The fonts are part of the Vite build. */
const urlsToPrecache = [...APP_SHELL_URLS];

/** @type {Map<string, number>} url → last access epoch ms */
const urlAccessMs = new Map();

const touch = (url) => {
  urlAccessMs.set(url, Date.now());
};

const timeoutFetch = async (request, timeoutMs = NETWORK_TIMEOUT_MS) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
};

const measureResponseBytes = async (response) => {
  const len = response.headers.get('Content-Length');
  if (len) {
    const parsedLength = Number.parseInt(len, 10);
    if (!Number.isNaN(parsedLength)) return parsedLength;
  }
  const buffer = await response.clone().arrayBuffer();
  return buffer.byteLength;
};

const collectCacheEntries = async (cacheName) => {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  const entries = [];
  for (const request of keys) {
    const response = await cache.match(request);
    if (!response) continue;
    const size = await measureResponseBytes(response);
    const url = request.url;
    entries.push({ request, url, size, last: urlAccessMs.get(url) || 0 });
  }
  return entries;
};

const evictLRUFromCache = async (cacheName, maxBytes) => {
  const cache = await caches.open(cacheName);
  const entries = await collectCacheEntries(cacheName);
  let total = entries.reduce((sum, entry) => sum + entry.size, 0);
  entries.sort((first, second) => first.last - second.last);
  let index = 0;
  while (total > maxBytes && index < entries.length) {
    const entry = entries[index++];
    await cache.delete(entry.request);
    urlAccessMs.delete(entry.url);
    total -= entry.size;
  }
};

const collectGlobalCacheEntries = async () => {
  const cacheNames = [CACHE_SHELL, CACHE_API, CACHE_IMAGES, CACHE_STATIC];
  const allEntries = [];
  for (const cacheName of cacheNames) {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    for (const request of keys) {
      const response = await cache.match(request);
      if (!response) continue;
      const size = await measureResponseBytes(response);
      const url = request.url;
      allEntries.push({ cacheName, request, url, size, last: urlAccessMs.get(url) || 0 });
    }
  }
  return allEntries;
};

const evictGlobalLRU = async (maxTotalBytes) => {
  const all = await collectGlobalCacheEntries();
  let total = all.reduce((sum, entry) => sum + entry.size, 0);
  all.sort((first, second) => first.last - second.last);
  let index = 0;
  while (total > maxTotalBytes && index < all.length) {
    const entry = all[index++];
    const cache = await caches.open(entry.cacheName);
    await cache.delete(entry.request);
    urlAccessMs.delete(entry.url);
    total -= entry.size;
  }
};

const enforceBudgetsAfterPut = async (cacheName) => {
  await evictLRUFromCache(cacheName, MAX_PER_CACHE_BYTES);
  await evictGlobalLRU(MAX_TOTAL_BYTES);
};

/** Only for a first visit that breaks off: later the app itself opens without a connection. */
const OFFLINE_TEXTS = {
  en: {
    title: 'You are offline',
    text: 'Archive Explorer has not been stored on this device yet. Open it again as soon as you have a connection.',
    retry: 'Try again',
  },
  de: {
    title: 'Du bist offline',
    text: 'Der Archive Explorer ist auf diesem Gerät noch nicht gespeichert. Öffne ihn wieder, sobald du eine Verbindung hast.',
    retry: 'Noch einmal versuchen',
  },
};

const offlinePage = () => {
  const lang = /^de\b/i.test(self.navigator?.language ?? '') ? 'de' : 'en';
  const { title, text, retry } = OFFLINE_TEXTS[lang];
  // The colors are those of styles/tokens.css, which cannot be loaded here.
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · Archive Explorer</title>
<style>
:root{color-scheme:light dark;--page:#edeee6;--ink:#0b2e31;--soft:#445f5b}
@media(prefers-color-scheme:dark){:root{--page:#0c1d1f;--ink:#f3eddd;--soft:#a3bdb8}}
body{margin:0;min-height:100vh;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2rem 1rem;text-align:center;background:var(--page);color:var(--ink);font:1rem/1.5 system-ui,sans-serif}
h1{margin:1rem 0 .5rem;font-size:1.5rem}
p{margin:0 auto 1.5rem;max-width:28rem;color:var(--soft)}
a{display:inline-flex;align-items:center;min-height:2.75rem;padding:0 1rem;border-radius:6px;background:#f0713c;color:#0b2e31;font-weight:700;text-decoration:none}
a:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
</style>
</head>
<body>
<main>
<svg viewBox="0 0 96 64" width="96" height="64" aria-hidden="true"><rect width="96" height="64" rx="8" fill="#0a4144"/><rect x="10" y="9" width="76" height="34" rx="4" fill="#fff1cf"/><rect x="10" y="37" width="76" height="6" fill="#f0713c"/><circle cx="32" cy="25" r="8" fill="#0a4144"/><circle cx="64" cy="25" r="8" fill="#0a4144"/><path d="M24 64l5-12h38l5 12z" fill="#061517"/></svg>
<h1>${title}</h1>
<p>${text}</p>
<a href="">${retry}</a>
</main>
</body>
</html>`;
};

const offlineApiResponse = () =>
  new Response(
    JSON.stringify({
      error: 'offline',
      message: 'The request could not be completed while offline.',
    }),
    { status: 503, headers: { 'Content-Type': 'application/json' } },
  );

const isImageRequest = (request) => {
  const url = new URL(request.url);
  const isImageHost = IMAGE_HOSTNAMES.has(url.hostname);
  const isImagePath =
    url.pathname.startsWith('/services/get-item-image.php') ||
    url.pathname.startsWith('/download/');
  const isImageDestination = request.destination === 'image';
  return isImageHost && (isImagePath || isImageDestination);
};

const SW_CACHE_TIME_HEADER = 'X-SW-Cache-Time';

const mergeSwCacheExposeHeaders = (source) => {
  const headers = new Headers(source);
  const existing = headers.get('Access-Control-Expose-Headers');
  const exposed = new Set(
    (existing ?? '')
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean),
  );
  exposed.add(SW_CACHE_TIME_HEADER);
  headers.set('Access-Control-Expose-Headers', [...exposed].join(', '));
  return headers;
};

/** Clone so the page can read X-SW-Cache-Time on cross-origin IA responses. */
const responseForClient = (response) =>
  new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: mergeSwCacheExposeHeaders(response.headers),
  });

const putInCache = async (cacheName, request, response) => {
  const cache = await caches.open(cacheName);
  const responseClone = response.clone();
  const headers = mergeSwCacheExposeHeaders(responseClone.headers);
  if (!headers.has(SW_CACHE_TIME_HEADER)) {
    headers.set(SW_CACHE_TIME_HEADER, String(Date.now()));
  }
  const responseToCache = new Response(responseClone.body, {
    status: responseClone.status,
    statusText: responseClone.statusText,
    headers,
  });
  await cache.put(request, responseToCache);
  touch(request.url);
  await enforceBudgetsAfterPut(cacheName);
};

/**
 * Stores a copy in the background. A full storage or a failing cache must never cost the answer
 * itself. The copy is made right away, before the page starts to read the body.
 */
const storeCopy = (event, cacheName, request, response) => {
  const copy = response.clone();
  event.waitUntil(
    putInCache(cacheName, request, copy).catch((error) =>
      console.warn('[SW] Not stored:', request.url, error),
    ),
  );
};

/** Stale-while-revalidate for IA JSON/API responses */
const handleApiStaleWhileRevalidate = (event, request) => {
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_API);
      const cached = await cache.match(request);

      const networkPromise = timeoutFetch(request, API_NETWORK_TIMEOUT_MS)
        .then((networkResponse) => {
          if (networkResponse.ok) storeCopy(event, CACHE_API, request, networkResponse);
          return networkResponse;
        })
        .catch(() => null);

      if (cached) {
        touch(request.url);
        event.waitUntil(networkPromise.then(() => undefined));
        return responseForClient(cached);
      }

      const fresh = await networkPromise;
      // The page has to know whether something is missing or the archive is busy.
      return fresh ? responseForClient(fresh) : offlineApiResponse();
    })(),
  );
};

/** Cache-first + background refresh for thumbnails */
const handleImageCacheFirst = (event, request) => {
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_IMAGES);
      const hit = await cache.match(request);
      if (hit) {
        touch(request.url);
        event.waitUntil(
          timeoutFetch(request)
            .then((res) => {
              if (res.ok) storeCopy(event, CACHE_IMAGES, request, res);
            })
            .catch(() => undefined),
        );
        return hit;
      }
      try {
        const networkResponse = await timeoutFetch(request);
        if (networkResponse.ok) storeCopy(event, CACHE_IMAGES, request, networkResponse);
        return networkResponse;
      } catch (e) {
        console.error('[SW] Image fetch failed:', e);
        return Response.error();
      }
    })(),
  );
};

/** Stale-while-revalidate for static / CDN assets */
const handleStaticStaleWhileRevalidate = (event, request) => {
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_STATIC);
      const cached = await cache.match(request);
      const fetchPromise = timeoutFetch(request)
        .then((networkResponse) => {
          if (networkResponse.status === 200) {
            storeCopy(event, CACHE_STATIC, request, networkResponse);
          }
          return networkResponse;
        })
        .catch(() => undefined);

      if (cached) {
        touch(request.url);
        event.waitUntil(fetchPromise.then(() => undefined));
        return cached;
      }
      const net = await fetchPromise;
      return net || Response.error();
    })(),
  );
};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_SHELL)
      .then((cache) => cache.addAll(urlsToPrecache))
      .catch((err) => console.error('[SW] Pre-cache failed:', err)),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      if ('navigationPreload' in self.registration) {
        try {
          await self.registration.navigationPreload.enable();
        } catch (e) {
          console.error('[SW] Navigation preload:', e);
        }
      }

      const keys = await caches.keys();
      const keep = new Set([CACHE_SHELL, CACHE_API, CACHE_IMAGES, CACHE_STATIC]);
      await Promise.all(
        keys
          .filter((name) => APP_CACHE_NAME.test(name) && !keep.has(name))
          .map((name) => caches.delete(name)),
      );

      await self.clients.claim();
    })(),
  );
});

const handleNavigate = async (event, request) => {
  try {
    const preloadResponse = await event.preloadResponse;
    if (preloadResponse) return preloadResponse;
    return await timeoutFetch(request);
  } catch {
    const cachedResponse = await caches.open(CACHE_SHELL).then((cache) => cache.match(BASE_PATH));
    touch(BASE_PATH);
    return (
      cachedResponse ||
      new Response(offlinePage(), { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
    );
  }
};

const routeFetch = (event, request, url) => {
  if (API_HOSTNAMES.has(url.hostname) && !isImageRequest(request)) {
    return handleApiStaleWhileRevalidate(event, request);
  }
  if (isImageRequest(request)) {
    return handleImageCacheFirst(event, request);
  }
  return handleStaticStaleWhileRevalidate(event, request);
};

// Keep credentials, provider metadata and OAuth callbacks out of every cache strategy.
const PRIVATE_ORIGINS = new Set([
  'https://openrouter.ai',
  'https://generativelanguage.googleapis.com',
  'https://oauth2.googleapis.com',
  'https://accounts.google.com',
]);

const isPrivateRequest = (request, url) =>
  request.cache === 'no-store' ||
  PRIVATE_ORIGINS.has(url.origin) ||
  ['authorization', 'x-goog-api-key', 'x-api-key'].some((name) => request.headers?.has(name)) ||
  ['code', 'state', 'error', 'access_token', 'openrouter_callback'].some((name) =>
    url.searchParams.has(name),
  );

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.protocol.startsWith('chrome-extension')) return;
  if (isPrivateRequest(request, url)) return;

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigate(event, request));
    return;
  }

  routeFetch(event, request, url);
});

self.addEventListener('message', (event) => {
  if (event.origin === self.location.origin && event.data?.type === 'CHECK_PRIVATE_FETCH') {
    event.ports[0]?.postMessage('PRIVATE_FETCH_BYPASS');
  }
  if (event.origin === self.location.origin && event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
