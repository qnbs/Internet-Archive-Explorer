import { readFileSync } from 'node:fs';
import path from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

type ActivationEvent = {
  waitUntil: (promise: Promise<unknown>) => void;
};

const serviceWorkerScript = readFileSync(path.resolve(process.cwd(), 'public/sw.js'), 'utf8');
const currentVersion = /CACHE_VERSION = '(v\d+)'/.exec(serviceWorkerScript)?.[1];
const serviceWorkerRegistrationScript = readFileSync(
  path.resolve(process.cwd(), 'public/sw-register.js'),
  'utf8',
);

describe('service worker origin isolation', () => {
  it('only removes obsolete caches owned by this app', async () => {
    const listeners = new Map<string, (event: ActivationEvent) => void>();
    const cacheNames = [
      'internet-archive-explorer-v5',
      'ia-explorer-shell-v13',
      'ia-explorer-api-v13',
      'ia-explorer-images-v13',
      'ia-explorer-static-v13',
      'ia-explorer-static-v17',
      `ia-explorer-shell-${currentVersion}`,
      `ia-explorer-api-${currentVersion}`,
      `ia-explorer-images-${currentVersion}`,
      `ia-explorer-static-${currentVersion}`,
      'sibling-app-cache',
      'ia-explorer-sibling-v1',
      'unrelated-cache',
    ];
    const deleteCache = vi.fn(async (name: string) => cacheNames.includes(name));
    const caches = {
      keys: vi.fn(async () => cacheNames),
      delete: deleteCache,
      open: vi.fn(),
    };
    const self = {
      location: { origin: 'https://apps.example' },
      registration: { scope: 'https://apps.example/Internet-Archive-Explorer/' },
      clients: { claim: vi.fn(async () => undefined) },
      addEventListener: (type: string, listener: (event: ActivationEvent) => void) => {
        listeners.set(type, listener);
      },
    };

    runInNewContext(serviceWorkerScript, { caches, URL, self });

    let activationPromise: Promise<unknown> | undefined;
    listeners.get('activate')?.({
      waitUntil: (promise) => {
        activationPromise = promise;
      },
    });
    if (!activationPromise) {
      throw new Error('Service worker activation did not register its cleanup promise.');
    }
    await activationPromise;

    expect(deleteCache.mock.calls.map(([name]) => name).sort()).toEqual([
      'ia-explorer-api-v13',
      'ia-explorer-images-v13',
      'ia-explorer-shell-v13',
      'ia-explorer-static-v13',
      'ia-explorer-static-v17',
      'internet-archive-explorer-v5',
    ]);
  });

  it('only unregisters this app service worker on development-like hosts', async () => {
    class ScriptElement {
      constructor(readonly src: string) {}
    }

    const registrationScript = new ScriptElement(
      'http://localhost:5173/Internet-Archive-Explorer/sw-register.js',
    );
    const appRegistration = {
      scope: 'http://localhost:5173/Internet-Archive-Explorer/',
      unregister: vi.fn(async () => true),
    };
    const siblingRegistration = {
      scope: 'http://localhost:5173/other-app/',
      unregister: vi.fn(async () => true),
    };
    const serviceWorker = {
      getRegistrations: vi.fn(async () => [appRegistration, siblingRegistration]),
      register: vi.fn(),
    };

    runInNewContext(serviceWorkerRegistrationScript, {
      document: {
        currentScript: null,
        querySelector: vi.fn(() => registrationScript),
      },
      HTMLScriptElement: ScriptElement,
      navigator: { serviceWorker },
      URL,
      window: { location: { hostname: 'localhost', origin: 'http://localhost:5173' } },
    });
    await Promise.resolve();

    expect(appRegistration.unregister).toHaveBeenCalledOnce();
    expect(siblingRegistration.unregister).not.toHaveBeenCalled();
    expect(serviceWorker.register).not.toHaveBeenCalled();
  });

  it('registers the production worker when loaded as an ES module', () => {
    class ScriptElement {
      constructor(readonly src: string) {}
    }

    const registrationScript = new ScriptElement(
      'https://archive.example/Internet-Archive-Explorer/sw-register.js',
    );
    const serviceWorker = {
      getRegistrations: vi.fn(),
      register: vi.fn(async () => ({ addEventListener: vi.fn() })),
    };

    runInNewContext(serviceWorkerRegistrationScript, {
      document: {
        currentScript: null,
        querySelector: vi.fn(() => registrationScript),
      },
      HTMLScriptElement: ScriptElement,
      navigator: { serviceWorker },
      URL,
      window: { location: { hostname: 'archive.example', origin: 'https://archive.example' } },
    });

    expect(serviceWorker.register).toHaveBeenCalledOnce();
    expect(serviceWorker.register).toHaveBeenCalledWith('/Internet-Archive-Explorer/sw.js', {
      scope: '/Internet-Archive-Explorer/',
      updateViaCache: 'none',
    });
  });
});
