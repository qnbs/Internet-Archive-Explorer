import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it, vi } from 'vitest';

const URL_OF_TEXT = 'https://archive.org/cors/book/book_djvu.txt';

/** Sends one request through the real service worker. */
const askWorker = async (answer: () => Promise<Response>, put = async () => undefined) => {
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
    caches: { open: async () => cache },
    self: {
      location: { origin: 'https://app.example' },
      registration: { scope: 'https://app.example/' },
      addEventListener: (type: string, listener: (event: object) => void) =>
        listeners.set(type, listener),
    },
  });
  let response: Promise<Response> | undefined;
  const background: Promise<unknown>[] = [];
  listeners.get('fetch')?.({
    request: { url: URL_OF_TEXT, method: 'GET', mode: 'cors', destination: '' },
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
