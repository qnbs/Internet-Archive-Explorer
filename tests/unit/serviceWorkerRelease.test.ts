import { describe, expect, it } from 'vitest';
import { FakeCaches, hashOf, SCOPE, startWorker } from './support/serviceWorker';

const CONTENT: Readonly<Record<string, string>> = {
  'index.html': '<meta name="app-version" content="bbbb">',
  'assets/app-b.js': 'new app',
  'assets/font.woff2': 'the font',
  'locales/de/common.json?v=b': 'Texte',
  'locales/en/common.json?v=b': 'texts',
};
const release = {
  version: 'bbbb',
  files: Object.fromEntries(
    Object.entries(CONTENT).map(([file, content]) => [file, hashOf(content)]),
  ),
};
const CACHE = 'ia-explorer-app-bbbb';
const OLD_CACHE = 'ia-explorer-app-aaaa';
const PAGE = CONTENT['index.html'];
const HTML = { 'Content-Type': 'text/html; charset=utf-8' };

const host = async (request: string | { url: string }) => {
  const url = typeof request === 'string' ? request : request.url;
  const isPage = url === SCOPE || url.endsWith('index.html');
  const content = isPage ? PAGE : (CONTENT[url.replace(SCOPE, '')] ?? url);
  return new Response(content, { headers: isPage ? HTML : {} });
};
const silent = (_request: unknown, options?: RequestInit) =>
  new Promise<Response>((_, reject) => {
    options?.signal?.addEventListener('abort', () => reject(new DOMException('', 'AbortError')));
  });
const offline = () => Promise.reject(new TypeError('Failed to fetch'));
const names = (caches: FakeCaches, name = CACHE) =>
  caches
    .urls(name)
    .map((url) => url.replace(SCOPE, ''))
    .sort();
const oldRelease = () => {
  const caches = new FakeCaches();
  caches.put(OLD_CACHE, `${SCOPE}index.html`, 'old page');
  caches.put(OLD_CACHE, `${SCOPE}assets/app-a.js`, 'old app');
  caches.put(OLD_CACHE, `${SCOPE}assets/font.woff2`, 'the font', {
    'X-App-File': hashOf('the font'),
  });
  caches.put(OLD_CACHE, `${SCOPE}locales/de/common.json?v=a`, 'Texte', {
    'X-App-File': hashOf('Texte'),
  });
  return caches;
};
const german = { version: 'aaaa', language: 'de' };

describe('a new version', () => {
  it('is stored as a whole, with the texts of the language in use', async () => {
    const { caches, send } = startWorker({ release, fetch: host, tabs: [german] });
    await send('install');
    expect(names(caches)).toEqual([
      'assets/app-b.js',
      'assets/font.woff2',
      'index.html',
      'locales/de/common.json?v=b',
    ]);
  });

  it('loads only what has changed', async () => {
    const worker = startWorker({
      caches: oldRelease(),
      release,
      fetch: host,
      tabs: [german],
    });
    await worker.send('install');
    expect(worker.network.mock.calls.map(([url]) => String(url).replace(SCOPE, '')).sort()).toEqual(
      ['assets/app-b.js', 'index.html'],
    );
    const texts = `${SCOPE}locales/de/common.json?v=b`;
    expect(await (await worker.request(texts))?.text()).toBe('Texte');
  });

  it.each([
    ['a file is missing', async () => new Response('', { status: 404 })],
    ['the host sends a page instead of a file', async () => new Response(PAGE, { headers: HTML })],
    ['the page is still the old one', async () => new Response('old page', { headers: HTML })],
    [
      'the texts belong to another version',
      async (request: string | { url: string }) =>
        String(request).includes('locales') ? new Response('Other texts') : host(request),
    ],
    ['the connection breaks', offline],
  ])('is not installed when %s', async (_name, fetch) => {
    const { send } = startWorker({ release, fetch });
    await expect(send('install')).rejects.toThrow();
  });

  it('hands over a text of the next release, but does not keep it as its own', async () => {
    const fetch = async () => new Response('Texts of the next release');
    const worker = startWorker({ release, fetch });
    const texts = `${SCOPE}locales/de/common.json?v=b`;
    expect(await (await worker.request(texts))?.text()).toBe('Texts of the next release');
    expect(names(worker.caches)).toEqual([]);
  });

  it('goes on where it stopped', async () => {
    const caches = new FakeCaches();
    caches.put(CACHE, `${SCOPE}assets/app-b.js`, 'app');
    const worker = startWorker({ caches, release, fetch: host, tabs: [german] });
    await worker.send('install');
    expect(worker.network.mock.calls.map(([url]) => url)).not.toContain(`${SCOPE}assets/app-b.js`);
  });

  it('loads nothing ahead for somebody who saves data, and keeps what was used', async () => {
    const worker = startWorker({ release, fetch: host, savesData: true });
    await worker.send('install');
    expect(worker.network).not.toHaveBeenCalled();
    await worker.visit();
    await worker.request(`${SCOPE}assets/app-b.js`);
    expect(names(worker.caches)).toEqual(['assets/app-b.js', 'index.html']);
  });

  it('comes from the network on a device without any room', async () => {
    const caches = new FakeCaches();
    caches.put('ia-explorer-images-v21', 'https://archive.org/cors/a/__ia_thumb.jpg');
    caches.putError = Object.assign(new Error('full'), { name: 'QuotaExceededError' });
    const worker = startWorker({ caches, release, fetch: host });
    await worker.send('install');
    expect(caches.store.has('ia-explorer-images-v21')).toBe(false);
    expect(await (await worker.visit())?.text()).toBe(PAGE);
  });
});

describe('opening the app', () => {
  it('takes the stored version without asking the network', async () => {
    const worker = startWorker({ release, fetch: host, tabs: [german] });
    await worker.send('install');
    worker.network.mockClear();
    expect(await (await worker.visit('?view=help'))?.text()).toBe(PAGE);
    expect(worker.network).not.toHaveBeenCalled();
  });

  it('does not wait long for a weak connection while the new version is incomplete', async () => {
    const worker = startWorker({ caches: oldRelease(), release, fetch: silent, speed: 100 });
    const start = Date.now();
    expect(await (await worker.visit())?.text()).toBe('old page');
    // 3 seconds, a hundred times as fast. Without a stored page it would be 15.
    expect(Date.now() - start).toBeLessThan(100);
  });

  it('leaves other pages of the site to the network', async () => {
    const worker = startWorker({ release, fetch: host, tabs: [german] });
    await worker.send('install');
    const address = `${SCOPE}LICENSE`;
    expect(await (await worker.request(address, { mode: 'navigate' }))?.text()).toBe(address);
  });
});

describe('the files of other versions', () => {
  const old = 'ia-explorer-static-v20';

  it('stay while a tab uses them', async () => {
    const caches = oldRelease();
    caches.put(old, `${SCOPE}assets/older.js`, 'older');
    const worker = startWorker({ caches, release, fetch: offline, tabs: [german] });
    await worker.send('activate');
    expect(await (await worker.request(`${SCOPE}assets/app-a.js`))?.text()).toBe('old app');
    expect(await (await worker.request(`${SCOPE}assets/older.js`))?.text()).toBe('older');
  });

  it('stay while a tab sleeps and does not answer', async () => {
    const worker = startWorker({ caches: oldRelease(), release, tabs: [{}], speed: 100 });
    await worker.send('activate');
    expect(worker.caches.store.has(OLD_CACHE)).toBe(true);
  });

  it('stay if the next version is storing them right now', async () => {
    const caches = new FakeCaches();
    caches.put('ia-explorer-app-cccc', `${SCOPE}assets/app-c.js`, 'next app');
    const worker = startWorker({ caches, release, isNextComing: true });
    await worker.send('activate');
    expect(caches.delete).not.toHaveBeenCalled();
  });

  it('go as soon as every tab has the new version, whatever other apps on the host do', async () => {
    const tabs = [{ version: 'bbbb', language: 'de' }, { url: 'https://app.example/other-app/' }];
    const worker = startWorker({ caches: oldRelease(), release, fetch: host, tabs });
    const origin = 'https://app.example';
    await worker.send('message', { origin, data: { type: 'PAGE_IS_THERE' } });
    expect(await worker.caches.keys()).toEqual([CACHE]);
  });
});
