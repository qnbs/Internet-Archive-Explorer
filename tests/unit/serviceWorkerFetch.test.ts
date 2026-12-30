import { expect, it, vi } from 'vitest';
import { FakeCaches, SCOPE, startWorker } from './support/serviceWorker';

const URL_OF_TEXT = 'https://archive.org/cors/book/book_djvu.txt';
const offline = () => Promise.reject(new TypeError('Failed to fetch'));

it('hands over the answer when it cannot be stored', async () => {
  const caches = new FakeCaches();
  caches.putError = new Error('QuotaExceededError');
  const worker = startWorker({ caches, fetch: async () => new Response('Call me Ishmael.') });
  const response = await worker.request(URL_OF_TEXT);
  expect(response?.status).toBe(200);
  expect(await response?.text()).toBe('Call me Ishmael.');
});

it.each([404, 429])('does not turn the status %i into "offline"', async (status) => {
  const worker = startWorker({ fetch: async () => new Response('', { status }) });
  expect((await worker.request(URL_OF_TEXT))?.status).toBe(status);
});

it('says so when there is no connection', async () => {
  const response = await startWorker({ fetch: offline }).request(URL_OF_TEXT);
  expect(response?.status).toBe(503);
  expect(await response?.json()).toMatchObject({ error: 'offline' });
});

/** The worker must not touch such a request at all. */
const expectUntouched = async (url: string, options: Partial<Request> = {}) => {
  const caches = new FakeCaches();
  const open = vi.spyOn(caches, 'open');
  const worker = startWorker({ caches });
  expect(await worker.request(url, options)).toBeUndefined();
  expect(open).not.toHaveBeenCalled();
  expect(worker.network).not.toHaveBeenCalled();
};

it.each([
  'https://openrouter.ai/api/v1/key',
  'https://openrouter.ai/api/v1/models',
  'https://generativelanguage.googleapis.com/v1beta/models',
  'https://oauth2.googleapis.com/token',
  `${SCOPE}?code=synthetic&state=test`,
  `${SCOPE}?openrouter_callback=1`,
])('leaves private requests entirely outside cache storage: %s', (url) => expectUntouched(url));

it('never reuses authenticated responses across accounts or offline', async () => {
  for (const identity of ['first', 'second', 'offline']) {
    const headers = new Headers({ Authorization: identity });
    await expectUntouched(URL_OF_TEXT, { headers });
  }
});

it('bypasses cache storage for no-store managed file downloads on archive.org/cors', () =>
  expectUntouched('https://archive.org/cors/disk/file.bin', { cache: 'no-store' }));

it.each([
  ['a film', 'https://archive.org/download/film/film.mp4', { destination: 'video' }],
  ['sound', 'https://archive.org/cors/book/01.mp3', { destination: 'audio' }],
  ['a file to keep', 'https://archive.org/download/film/film.mp4', {}],
  [
    'a picture nobody may read',
    'https://archive.org/download/a/a.jpg',
    { destination: 'image', mode: 'no-cors' },
  ],
] as const)('sends %s straight to the network', (_name, url, options) =>
  expectUntouched(url, options),
);

const COVER = 'https://archive.org/cors/one/__ia_thumb.jpg';
const AS_COVER = { destination: 'image' } as const;

it('stores a cover and does not ask for it again', async () => {
  const worker = startWorker({ fetch: async () => new Response('picture') });
  await worker.request(COVER, AS_COVER);
  const again = await worker.request(COVER, AS_COVER);
  expect(await again?.text()).toBe('picture');
  expect(worker.network).toHaveBeenCalledTimes(1);
});

it('shows a cover older than a month, and looks for a new one', async () => {
  const caches = new FakeCaches();
  const old = String(Date.now() - 31 * 24 * 60 * 60 * 1000);
  caches.put('ia-explorer-images-v21', COVER, 'old', { 'X-SW-Cache-Time': old });
  const worker = startWorker({ caches, fetch: async () => new Response('new') });
  expect(await (await worker.request(COVER, AS_COVER))?.text()).toBe('old');
  expect(await (await worker.request(COVER, AS_COVER))?.text()).toBe('new');
  expect(worker.network).toHaveBeenCalledTimes(1);
});

it('makes room by removing what was used least, but not after every single file', async () => {
  const caches = new FakeCaches();
  const size = { 'Content-Length': String(30 * 1024 * 1024) };
  const images = 'ia-explorer-images-v21';
  caches.put(images, 'https://archive.org/cors/old/x.jpg', '', { ...size, 'X-SW-Cache-Time': '1' });
  caches.put(images, 'https://archive.org/cors/new/x.jpg', '', { ...size, 'X-SW-Cache-Time': '2' });
  const worker = startWorker({ caches });
  await worker.request(COVER, AS_COVER);
  expect(caches.urls(images)).toEqual(['https://archive.org/cors/new/x.jpg', COVER]);

  const open = vi.spyOn(caches, 'open');
  await worker.request('https://archive.org/cors/two/__ia_thumb.jpg', AS_COVER);
  // Once to store it. Looking through all caches again would open them as well.
  expect(open).toHaveBeenCalledTimes(1);
});

it.each([
  ['de-AT', 'Du bist offline', 'Noch einmal versuchen'],
  ['fr', 'You are offline', 'Try again'],
])('explains a first visit without a connection in %s', async (language, title, retry) => {
  const page = await startWorker({ fetch: offline, language }).visit();
  const text = (await page?.text()) ?? '';
  expect(page?.headers.get('Content-Type')).toContain('text/html');
  expect(text).toContain(`<h1>${title}</h1>`);
  expect(text).toContain(`${retry}</a>`);
});
