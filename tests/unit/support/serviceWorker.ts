import { createHash, webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { vi } from 'vitest';

export const ORIGIN = 'https://app.example';
export const SCOPE = `${ORIGIN}/Internet-Archive-Explorer/`;

/** As `scripts/offlineFiles.mjs` writes it into the worker. */
export const hashOf = (content: string) =>
  createHash('sha256').update(content).digest('hex').slice(0, 10);

type Listener = (event: object) => void;
interface Tab {
  /** Another app on the same host, if it lies outside of this one. */
  url?: string;
  version?: string;
  language?: string;
}
interface Release {
  version: string;
  files: Record<string, string>;
}

/** Caches as the browser has them, but in memory. */
export class FakeCaches {
  readonly store = new Map<string, Map<string, Response>>();
  /** Set to let every write fail. */
  putError?: Error;

  private cacheOf(name: string) {
    const entries = this.store.get(name) ?? new Map<string, Response>();
    this.store.set(name, entries);
    const urlOf = (request: string | Request) =>
      typeof request === 'string' ? request : request.url;
    return {
      match: async (request: string | Request) => entries.get(urlOf(request))?.clone(),
      keys: async () => [...entries.keys()].map((url) => ({ url })),
      delete: async (request: string | Request) => entries.delete(urlOf(request)),
      put: async (request: string | Request, response: Response) => {
        if (this.putError) throw this.putError;
        entries.set(urlOf(request), response);
      },
    };
  }

  open = async (name: string) => this.cacheOf(name);
  has = async (name: string) => this.store.has(name);
  keys = async () => [...this.store.keys()];
  delete = vi.fn(async (name: string) => this.store.delete(name));
  match = async (request: string | Request, { cacheName }: { cacheName: string }) =>
    this.store.has(cacheName) ? this.cacheOf(cacheName).match(request) : undefined;

  put(name: string, url: string, body = '', headers: Record<string, string> = {}) {
    const entries = this.store.get(name) ?? new Map<string, Response>();
    this.store.set(name, entries.set(url, new Response(body, { headers })));
  }
  urls = (name: string) => [...(this.store.get(name)?.keys() ?? [])];
}

interface Surroundings {
  caches?: FakeCaches;
  release?: Release;
  fetch?: (request: string | { url: string }, options?: RequestInit) => Promise<Response>;
  tabs?: Tab[];
  language?: string;
  savesData?: boolean;
  /** Another version is being stored at the same time. */
  isNextComing?: boolean;
  /** Shortens every pause, so that a test does not have to wait. */
  speed?: number;
}

/** Starts the real `public/sw.js` with a browser around it that a test can shape. */
export const startWorker = ({
  caches = new FakeCaches(),
  release,
  fetch = async () => new Response('from the network'),
  tabs = [],
  language = 'en-US',
  savesData = false,
  isNextComing = false,
  speed = 1,
}: Surroundings = {}) => {
  const listeners = new Map<string, Listener>();
  const network = vi.fn(fetch);
  const skipWaiting = vi.fn();
  const source = readFileSync('public/sw.js', 'utf8');
  const placeholder = "const RELEASE = { version: 'dev', files: {} };";
  if (!source.includes(placeholder)) throw new Error('The build finds no place for its files.');
  const answerAs = (tab: Tab) => ({
    url: tab.url ?? SCOPE,
    postMessage: (_question: unknown, [port]: MessagePort[]) =>
      tab.version && port.postMessage(tab),
  });
  runInNewContext(
    release ? source.replace(placeholder, `const RELEASE = ${JSON.stringify(release)};`) : source,
    {
      URL,
      Headers,
      Response,
      AbortController,
      crypto: webcrypto,
      MessageChannel,
      setTimeout: (task: () => void, ms: number) => setTimeout(task, ms / speed),
      clearTimeout,
      console: { warn: vi.fn(), error: vi.fn() },
      fetch: network,
      caches,
      self: {
        navigator: { language, connection: { saveData: savesData } },
        location: { origin: ORIGIN },
        registration: { scope: SCOPE, installing: isNextComing ? {} : null },
        clients: { claim: vi.fn(async () => undefined), matchAll: async () => tabs.map(answerAs) },
        skipWaiting,
        addEventListener: (type: string, listener: Listener) => listeners.set(type, listener),
      },
    },
  );

  const send = async (type: string, event: object = {}) => {
    const background: Promise<unknown>[] = [];
    listeners.get(type)?.({
      ...event,
      waitUntil: (promise: Promise<unknown>) => background.push(promise),
    });
    await Promise.all(background);
  };
  /** Undefined if the worker leaves the request to the browser. */
  const request = async (url: string, options: Partial<Request> = {}) => {
    let answer: Promise<Response> | undefined;
    const background: Promise<unknown>[] = [];
    listeners.get('fetch')?.({
      request: { url, method: 'GET', mode: 'cors', destination: '', ...options },
      respondWith: (promise: Promise<Response>) => {
        answer = promise;
      },
      waitUntil: (promise: Promise<unknown>) => background.push(promise),
    });
    const response = await answer;
    await Promise.all(background);
    return response;
  };
  const visit = (address = '') => request(SCOPE + address, { mode: 'navigate' });
  return { caches, network, send, request, visit, skipWaiting };
};
