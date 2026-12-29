import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it, vi } from 'vitest';

const URL_OF_TEXT = 'https://archive.org/cors/book/book_djvu.txt';

/** Sends one request through the real service worker. */
const askWorker = async (
  answer: () => Promise<Response>,
  put = async () => undefined,
  request: Partial<Request> = {},
  open = vi.fn(),
  language = 'en-US',
) => {
  const listeners = new Map<string, (event: object) => void>();
  const cache = { match: async () => undefined, keys: async () => [], delete: vi.fn(), put };
  runInNewContext(readFileSync('public/sw.js', 'utf8'), {
    URL,
    Headers,
    Response,
    AbortController,
    setTimeout,
    clearTimeout,
    console: { warn: vi.fn(), error: vi.fn() },
    fetch: answer,
    caches: {
      open: async () => {
        open();
        return cache;
      },
    },
    self: {
      navigator: { language },
      location: { origin: 'https://app.example' },
      registration: { scope: 'https://app.example/' },
      addEventListener: (type: string, listener: (event: object) => void) =>
        listeners.set(type, listener),
    },
  });
  let response: Promise<Response> | undefined;
  const background: Promise<unknown>[] = [];
  listeners.get('fetch')?.({
    request: { url: URL_OF_TEXT, method: 'GET', mode: 'cors', destination: '', ...request },
    respondWith: (promise: Promise<Response>) => (response = promise),
    waitUntil: (promise: Promise<unknown>) => background.push(promise),
  });
  const received = await response;
  await Promise.all(background);
  return received;
};

it('hands over the answer when it cannot be stored', async () => {
  const response = await askWorker(
    async () => new Response('Call me Ishmael.'),
    () => Promise.reject(new Error('QuotaExceededError')),
  );
  expect(response?.status).toBe(200);
  expect(await response?.text()).toBe('Call me Ishmael.');
});

it.each([404, 429])('does not turn the status %i into "offline"', async (status) => {
  const response = await askWorker(async () => new Response('', { status }));
  expect(response?.status).toBe(status);
});

it('says so when there is no connection', async () => {
  const response = await askWorker(() => Promise.reject(new TypeError('Failed to fetch')));
  expect(response?.status).toBe(503);
  expect(await response?.json()).toMatchObject({ error: 'offline' });
});

it.each([
  'https://openrouter.ai/api/v1/key',
  'https://openrouter.ai/api/v1/models',
  'https://generativelanguage.googleapis.com/v1beta/models',
  'https://oauth2.googleapis.com/token',
  'https://app.example/?code=synthetic&state=test',
  'https://app.example/Internet-Archive-Explorer/?openrouter_callback=1',
])('leaves private requests entirely outside cache storage: %s', async (url) => {
  const open = vi.fn();
  const network = vi.fn(async () => new Response('{}'));
  const response = await askWorker(network, undefined, { url }, open);
  expect(open).not.toHaveBeenCalled();
  expect(network).not.toHaveBeenCalled();
  expect(response).toBeUndefined();
});

it('never reuses authenticated responses across accounts or offline', async () => {
  const open = vi.fn();
  for (const identity of ['first', 'second', 'offline']) {
    const headers = new Headers({ Authorization: identity });
    await askWorker(async () => new Response('{}'), undefined, { headers }, open);
  }
  expect(open).not.toHaveBeenCalled();
});

it('bypasses cache storage for no-store managed file downloads on archive.org/cors', async () => {
  const open = vi.fn();
  const network = vi.fn(async () => new Response('bin'));
  const response = await askWorker(
    network,
    undefined,
    { url: 'https://archive.org/cors/disk/file.bin', cache: 'no-store' },
    open,
  );
  expect(open).not.toHaveBeenCalled();
  expect(network).not.toHaveBeenCalled();
  expect(response).toBeUndefined();
});

it.each([
  ['de-AT', 'Du bist offline', 'Noch einmal versuchen'],
  ['fr', 'You are offline', 'Try again'],
])('explains a first visit without a connection in %s', async (language, title, retry) => {
  const failed = () => Promise.reject(new TypeError('Failed to fetch'));
  const request = { url: 'https://app.example/', mode: 'navigate' } as const;
  const page = await askWorker(failed, undefined, request, undefined, language);
  const text = (await page?.text()) ?? '';
  expect(page?.headers.get('Content-Type')).toContain('text/html');
  expect(text).toContain(`<h1>${title}</h1>`);
  expect(text).toContain(`${retry}</a>`);
});
