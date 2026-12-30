import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it, vi } from 'vitest';

class ScriptElement {
  constructor(readonly src: string) {}
}

type Message = { type: string };
const workerOf = (version?: string) => ({
  postMessage: vi.fn((message: Message, ports?: MessagePort[]) => {
    if (message.type === 'WHICH_VERSION' && version) ports?.[0].postMessage(version);
  }),
});

/** Opens the page of version "a" with the real `public/sw-register.js`. */
const openPage = async (
  controller?: ReturnType<typeof workerOf>,
  update = async (): Promise<void> => undefined,
) => {
  const workers = Object.assign(new EventTarget(), {
    controller,
    register: vi.fn(async () => registration),
  });
  const registration = { update: vi.fn(update), installing: null, waiting: null };
  const window = Object.assign(new EventTarget(), {
    location: { hostname: 'archive.example', origin: 'https://archive.example' },
    isAppShown: true,
    waitingServiceWorker: undefined,
  });
  const announced = vi.fn();
  window.addEventListener('swUpdateReady', announced);
  const script = new ScriptElement(
    'https://archive.example/Internet-Archive-Explorer/sw-register.js',
  );
  const document = Object.assign(new EventTarget(), {
    currentScript: null,
    querySelector: (selector: string) => {
      if (selector === 'meta[name="app-version"]') return { content: 'a' };
      return selector.startsWith('meta') ? null : script;
    },
    documentElement: { lang: 'de' },
    readyState: 'complete',
    visibilityState: 'visible',
  });
  runInNewContext(readFileSync('public/sw-register.js', 'utf8'), {
    document,
    window,
    navigator: { serviceWorker: workers },
    HTMLScriptElement: ScriptElement,
    MessageChannel,
    CustomEvent,
    Date,
    URL,
    setTimeout,
  });
  await vi.waitFor(() => expect(workers.register).toHaveBeenCalled());
  /** Messages between the ports need a moment. */
  const settle = () => new Promise((resolve) => setTimeout(resolve, 50));
  await settle();
  return { workers, registration, document, announced, settle };
};

it('registers the worker for this app only, and past the cache of the browser', async () => {
  const { workers } = await openPage();
  expect(workers.register).toHaveBeenCalledOnce();
  expect(workers.register).toHaveBeenCalledWith('/Internet-Archive-Explorer/sw.js', {
    scope: '/Internet-Archive-Explorer/',
    updateViaCache: 'none',
  });
});

it('compares the versions without a connection as well', async () => {
  const { announced } = await openPage(workerOf('b'), async () => {
    throw new TypeError('Failed to fetch');
  });
  expect(announced).toHaveBeenCalledOnce();
});

it('announces a new version when its worker takes over, but not the first worker', async () => {
  const { workers, announced, settle } = await openPage();
  workers.controller = workerOf('a');
  workers.dispatchEvent(new Event('controllerchange'));
  await settle();
  expect(announced).not.toHaveBeenCalled();

  workers.controller = workerOf('b');
  workers.dispatchEvent(new Event('controllerchange'));
  await settle();
  expect(announced).toHaveBeenCalledOnce();
});

it('announces a page from an old cache of the browser, and stays quiet with a worker that cannot answer', async () => {
  expect((await openPage(workerOf('b'))).announced).toHaveBeenCalledOnce();
  expect((await openPage(workerOf('a'))).announced).not.toHaveBeenCalled();
  expect((await openPage(workerOf())).announced).not.toHaveBeenCalled();
});

it('tells the worker its version and language', async () => {
  const { workers } = await openPage();
  const { port1, port2 } = new MessageChannel();
  const answer = new Promise((resolve) => {
    port1.onmessage = ({ data }) => resolve(data);
  });
  workers.dispatchEvent(
    Object.assign(new Event('message'), { data: { type: 'WHAT_DO_YOU_RUN' }, ports: [port2] }),
  );
  expect(await answer).toEqual({ version: 'a', language: 'de' });
});

it('looks for a new version when a tab comes back after more than an hour', async () => {
  const { document, registration } = await openPage();
  registration.update.mockClear();
  document.dispatchEvent(new Event('visibilitychange'));
  expect(registration.update).not.toHaveBeenCalled();
  const now = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 61 * 60 * 1000);
  document.dispatchEvent(new Event('visibilitychange'));
  document.dispatchEvent(new Event('visibilitychange'));
  expect(registration.update).toHaveBeenCalledOnce();
  now.mockRestore();
});
