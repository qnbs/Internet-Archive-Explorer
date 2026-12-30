/**
 * Archive Explorer: Service Worker
 *
 * The app itself: one cache per version, filled as a whole and used first, so that the page and its
 * scripts always belong together. Search answers of the archive: the stored one, and a new one in
 * the background. Covers: the stored one. Films, sound and downloads: always from the network.
 */

/** The build writes its version and its files in here (scripts/offlineFiles.mjs). */
const RELEASE = { version: 'dev', files: {} };

const CACHE_VERSION = 'v21';
const CACHE_APP = `ia-explorer-app-${RELEASE.version}`;
const CACHE_API = `ia-explorer-api-${CACHE_VERSION}`;
const CACHE_IMAGES = `ia-explorer-images-${CACHE_VERSION}`;
const OWN_CACHES = new Set([CACHE_APP, CACHE_API, CACHE_IMAGES]);
// Keep cache ownership aligned with the recovery action in utils/pwaReset.ts.
const APP_CACHE_NAME =
  /^(?:ia-explorer-app-[0-9a-z]+|(?:ia-explorer-(?:shell|api|images|static)|internet-archive-explorer)-v\d+)$/;
/** Caches that hold files of the app, also those of older releases. */
const APP_FILES_CACHE_NAME = /^ia-explorer-(?:app|shell|static)-/;
const API_HOSTNAMES = new Set(['archive.org', 'www.archive.org', 'web.archive.org']);
const IMAGE_HOSTNAMES = new Set(['archive.org', 'www.archive.org']);
/** Default for pages, covers and files of the app */
const NETWORK_TIMEOUT_MS = 15000;
/** With a stored copy at hand nobody has to wait for a connection that hardly works. */
const NETWORK_TIMEOUT_WITH_COPY_MS = 3000;
/** IA advancedsearch/metadata/CDX can exceed 15s under load; must exceed shell timeout so SW does not return 503 before the origin responds */
const API_NETWORK_TIMEOUT_MS = 30000;

const MAX_PER_CACHE_BYTES = 50 * 1024 * 1024;
const MAX_COVER_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const PARALLEL_FILES = 6;

const BASE_PATH = new URL(self.registration.scope).pathname;
const START_URL = new URL('index.html', self.registration.scope).href;

/** Address → hash of the content, for every file of this version. */
const APP_FILES = new Map(
  Object.entries(RELEASE.files).map(([file, hash]) => [
    new URL(file, self.registration.scope).href,
    hash,
  ]),
);

const languageOf = (url) => /\/locales\/(\w+)\//.exec(url)?.[1];
const LANGUAGES = [...new Set([...APP_FILES.keys()].map(languageOf).filter(Boolean))];

const timeoutFetch = async (request, timeoutMs = NETWORK_TIMEOUT_MS, options = {}) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(request, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
};

// --- The files of the app -------------------------------------------------------------------------

const FILE_HASH_HEADER = 'X-App-File';

/** Somebody who saves data only gets what they use, and nothing in the background. */
const savesData = () => self.navigator?.connection?.saveData === true;

const notStored = (url) => (error) => console.warn('[SW] Not stored:', url, error);

const appFileCaches = async () => (await caches.keys()).filter((n) => APP_FILES_CACHE_NAME.test(n));

const findIn = (cacheName, url) => caches.match(url, { cacheName, ignoreVary: true });

/**
 * A tab that is still open runs the version before. Its files have other names, so they can be
 * looked up in all versions without mixing them.
 */
const findAppFile = async (url) => {
  const current = await findIn(CACHE_APP, url);
  if (current) return current;
  for (const name of await appFileCaches()) {
    const older = name !== CACHE_APP && (await findIn(name, url));
    if (older) return older;
  }
  return undefined;
};

/** As `scripts/offlineFiles.mjs` writes it into the list of files. */
const hashOf = async (content) => {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', content));
  const hex = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return hex.slice(0, 10);
};

/**
 * During a release the host can already send the next version of a file under this address, because
 * it does not look at what follows the "?". The page itself is recognized by its version.
 */
const putAppFile = async (url, response) => {
  const hash = APP_FILES.get(url);
  const content = await response.arrayBuffer();
  if (url !== START_URL && (await hashOf(content)) !== hash) {
    throw new Error(`From another version: ${url}`);
  }
  const headers = new Headers(response.headers);
  headers.set(FILE_HASH_HEADER, hash);
  const cache = await caches.open(CACHE_APP);
  await cache.put(url, new Response(content, { status: 200, headers }));
};

const storedUrls = async () => {
  if (!(await caches.has(CACHE_APP))) return new Set();
  const cache = await caches.open(CACHE_APP);
  return new Set((await cache.keys()).map(({ url }) => url));
};

const missingFiles = async (languages) => {
  const stored = await storedUrls();
  const isWanted = (url) => !languageOf(url) || languages.includes(languageOf(url));
  return [...APP_FILES.keys()].filter((url) => !stored.has(url) && isWanted(url));
};

let isKnownToBeComplete = false;
/** The app needs all of its files, and the texts of one language. */
const isComplete = async () => {
  if (isKnownToBeComplete || APP_FILES.size === 0) return isKnownToBeComplete;
  const missing = await missingFiles(LANGUAGES);
  isKnownToBeComplete =
    missing.every(languageOf) &&
    LANGUAGES.some((language) => missing.every((url) => languageOf(url) !== language));
  return isKnownToBeComplete;
};

/** Asks every open tab for its version and language. One that sleeps does not answer. */
const askTabs = async () => {
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  // Other apps can live on the same host, and they do not know the question.
  const tabs = windows.filter(({ url }) => url.startsWith(self.registration.scope));
  const ask = (tab) =>
    new Promise((resolve) => {
      const { port1, port2 } = new MessageChannel();
      const timeout = setTimeout(() => resolve({}), 1000);
      port1.onmessage = ({ data }) => {
        clearTimeout(timeout);
        resolve(data);
      };
      tab.postMessage({ type: 'WHAT_DO_YOU_RUN' }, [port2]);
    });
  return Promise.all(tabs.map(ask));
};

const languagesInUse = async () => {
  const languages = (await askTabs()).map(({ language }) => language);
  const known = LANGUAGES.filter((language) => languages.includes(language));
  return known.length > 0 ? known : LANGUAGES;
};

const filesWithHash = async (name) => {
  const cache = await caches.open(name);
  const urls = (await cache.keys()).map(({ url }) => url);
  const files = await Promise.all(
    urls.map(async (url) => {
      const hash = (await cache.match(url))?.headers.get(FILE_HASH_HEADER);
      return [hash, { name, url }];
    }),
  );
  return files.filter(([hash]) => hash);
};

/** Content → where an older version has stored the same content. */
const olderFiles = async () => {
  const older = (await appFileCaches()).filter((name) => name !== CACHE_APP);
  return new Map((await Promise.all(older.map(filesWithHash))).flat());
};

const loadAppFile = async (url) => {
  // The other files carry their version in the name. Only the page itself could be an old one.
  const cache = /\/(assets|locales)\//.test(url) ? 'default' : 'no-cache';
  const response = await timeoutFetch(url, NETWORK_TIMEOUT_MS, { cache, priority: 'low' });
  const isPage = /text\/html/.test(response.headers.get('Content-Type') ?? '');
  if (!response.ok || isPage !== (url === START_URL)) throw new Error(`Not the file: ${url}`);
  if (isPage && !(await response.clone().text()).includes(RELEASE.version)) {
    throw new Error('The page belongs to another version.');
  }
  return response;
};

const storeMissingFiles = async () => {
  const missing = await missingFiles(await languagesInUse());
  if (missing.length === 0) return;
  const older = await olderFiles();
  const storeNext = async () => {
    for (let url = missing.pop(); url; url = missing.pop()) {
      const known = older.get(APP_FILES.get(url));
      const copy = known && (await findIn(known.name, known.url));
      await putAppFile(url, copy ?? (await loadAppFile(url)));
    }
  };
  await Promise.all(Array.from({ length: PARALLEL_FILES }, storeNext));
};

/** A worker without its files is not installed. The browser tries again at the next visit. */
const storeRelease = async () => {
  if (savesData()) return;
  try {
    await storeMissingFiles();
  } catch (error) {
    if (error.name !== 'QuotaExceededError') throw error;
    // Covers come back. A device without any room still gets the new version, from the network.
    await caches.delete(CACHE_IMAGES);
    await storeMissingFiles().catch((again) => console.warn('[SW] No room for the app:', again));
  }
};

const isStartPage = (url) =>
  url.origin === self.location.origin &&
  [BASE_PATH, `${BASE_PATH}index.html`].includes(url.pathname);

const handleNavigate = async (event, request, url) => {
  const isStart = isStartPage(url);
  if (isStart && (await isComplete())) {
    const page = await findIn(CACHE_APP, START_URL);
    if (page) return page;
  }
  const copy = await findAppFile(START_URL);
  try {
    const response = await timeoutFetch(
      request,
      isStart && copy ? NETWORK_TIMEOUT_WITH_COPY_MS : NETWORK_TIMEOUT_MS,
    );
    if (isStart && response.ok) event.waitUntil(keepPage(response.clone()));
    return response;
  } catch {
    return (
      copy ??
      new Response(offlinePage(), { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
    );
  }
};

/** Without a complete version, for example to save data, the app keeps what somebody has used. */
const keepPage = async (response) => {
  const text = await response.clone().text();
  if (APP_FILES.has(START_URL) && text.includes(RELEASE.version)) {
    await putAppFile(START_URL, response).catch(notStored(START_URL));
  }
};

const handleAppFile = async (event, request) => {
  const stored = await findAppFile(request.url);
  if (stored) return stored;
  const response = await timeoutFetch(request);
  if (response.ok && APP_FILES.has(request.url)) {
    event.waitUntil(putAppFile(request.url, response.clone()).catch(notStored(request.url)));
  }
  return response;
};

/** Then a cache that looks foreign can be the one that the next version is filling right now. */
const isNextVersionComing = () =>
  Boolean(self.registration.installing || self.registration.waiting);

/** The files of an older version stay until no tab uses them any more. */
const removeOldCaches = async () => {
  if (isNextVersionComing()) return;
  const old = (await caches.keys()).filter((n) => APP_CACHE_NAME.test(n) && !OWN_CACHES.has(n));
  const inUse = old.filter((name) => APP_FILES_CACHE_NAME.test(name));
  await Promise.all(old.filter((n) => !inUse.includes(n)).map((name) => caches.delete(name)));
  if (inUse.length === 0) return;
  const tabs = await askTabs();
  if (isNextVersionComing() || tabs.some(({ version }) => version !== RELEASE.version)) return;
  await Promise.all(inUse.map((name) => caches.delete(name)));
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

// --- Answers and covers of the archive -----------------------------------------------------------

/** @type {Map<string, number>} url → last access epoch ms */
const urlAccessMs = new Map();

const touch = (url) => {
  urlAccessMs.set(url, Date.now());
};

const measureResponseBytes = async (response) => {
  const length = Number.parseInt(response.headers.get('Content-Length') ?? '', 10);
  return Number.isNaN(length) ? (await response.arrayBuffer()).byteLength : length;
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

const storedAt = (response) => Number(response.headers.get(SW_CACHE_TIME_HEADER)) || 0;

const evictLRUFromCache = async (cacheName) => {
  const cache = await caches.open(cacheName);
  const entries = [];
  for (const request of await cache.keys()) {
    const response = await cache.match(request);
    if (!response) continue;
    // The worker forgets what was used last whenever the browser stops it.
    const last = urlAccessMs.get(request.url) ?? storedAt(response);
    entries.push({ request, last, size: await measureResponseBytes(response) });
  }
  let total = entries.reduce((sum, { size }) => sum + size, 0);
  entries.sort((first, second) => first.last - second.last);
  for (const { request, size } of entries) {
    if (total <= MAX_PER_CACHE_BYTES) return;
    await cache.delete(request);
    urlAccessMs.delete(request.url);
    total -= size;
  }
};

const CLEAN_UP_AFTER_FILES = 50;
const CLEAN_UP_AFTER_MS = 60_000;
let filesSinceCleanUp = 0;
let cleanedUpAt = 0;

/** Looks at every stored file, so once for many of them is enough. */
const cleanUpSometimes = async () => {
  filesSinceCleanUp += 1;
  const isDue = Date.now() - cleanedUpAt > CLEAN_UP_AFTER_MS;
  if (filesSinceCleanUp < CLEAN_UP_AFTER_FILES && !isDue) return;
  filesSinceCleanUp = 0;
  cleanedUpAt = Date.now();
  await evictLRUFromCache(CACHE_API);
  await evictLRUFromCache(CACHE_IMAGES);
};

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
  await cleanUpSometimes();
};

/**
 * Stores a copy in the background. A full storage or a failing cache must never cost the answer
 * itself. The copy is made right away, before the page starts to read the body.
 */
const storeCopy = (event, cacheName, request, response) => {
  const copy = response.clone();
  event.waitUntil(putInCache(cacheName, request, copy).catch(notStored(request.url)));
};

const offlineApiResponse = () =>
  new Response(
    JSON.stringify({
      error: 'offline',
      message: 'The request could not be completed while offline.',
    }),
    { status: 503, headers: { 'Content-Type': 'application/json' } },
  );

/** Stale-while-revalidate for IA JSON/API responses */
const handleApiStaleWhileRevalidate = async (event, request) => {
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
};

const isImageRequest = (request, url) =>
  IMAGE_HOSTNAMES.has(url.hostname) &&
  (request.destination === 'image' || url.pathname.startsWith('/services/get-item-image.php'));

/** The stored cover. One that is older than a month is looked up again in the background. */
const handleImageCacheFirst = async (event, request) => {
  const load = async () => {
    const response = await timeoutFetch(request);
    if (response.ok) storeCopy(event, CACHE_IMAGES, request, response);
    return response;
  };
  const stored = await findIn(CACHE_IMAGES, request);
  if (!stored) return load();
  touch(request.url);
  if (Date.now() - storedAt(stored) > MAX_COVER_AGE_MS) event.waitUntil(load().catch(() => null));
  return stored;
};

// --- Events ----------------------------------------------------------------------------------------

self.addEventListener('install', (event) => {
  event.waitUntil(storeRelease());
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Versions up to v20 asked the network for every page. Now the stored one comes first.
      await self.registration.navigationPreload?.disable().catch(() => undefined);
      await self.clients.claim();
      await removeOldCaches();
    })(),
  );
});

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

/** Such an answer could not be kept: the browser hides it, or it is a whole film. */
const isForTheNetworkOnly = (request, url) =>
  ['audio', 'video', 'track'].includes(request.destination) ||
  request.headers?.has('range') ||
  (request.destination === 'image'
    ? request.mode === 'no-cors'
    : url.pathname.startsWith('/download/'));

const answerFor = (event, request, url) => {
  if (url.origin === self.location.origin) {
    const isAppFile =
      APP_FILES.has(url.href) ||
      [`${BASE_PATH}assets/`, `${BASE_PATH}locales/`].some((path) => url.pathname.startsWith(path));
    return isAppFile ? handleAppFile(event, request) : undefined;
  }
  if (!API_HOSTNAMES.has(url.hostname) || isForTheNetworkOnly(request, url)) return undefined;
  if (isImageRequest(request, url)) return handleImageCacheFirst(event, request);
  return handleApiStaleWhileRevalidate(event, request);
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || isPrivateRequest(request, url)) return;
  const answer =
    request.mode === 'navigate'
      ? handleNavigate(event, request, url)
      : answerFor(event, request, url);
  if (answer) event.respondWith(answer);
});

const ON_MESSAGE = {
  CHECK_PRIVATE_FETCH: (event) => event.ports[0]?.postMessage('PRIVATE_FETCH_BYPASS'),
  WHICH_VERSION: (event) => event.ports[0]?.postMessage(RELEASE.version),
  SKIP_WAITING: () => self.skipWaiting(),
  /** A page has loaded completely, so now there is time for what waited. */
  PAGE_IS_THERE: (event) =>
    event.waitUntil(
      storeRelease()
        .then(removeOldCaches)
        .catch((error) => console.warn('[SW] Not complete yet:', error)),
    ),
};

self.addEventListener('message', (event) => {
  if (event.origin !== self.location.origin) return;
  const type = event.data?.type;
  if (Object.hasOwn(ON_MESSAGE, type)) ON_MESSAGE[type](event);
});
