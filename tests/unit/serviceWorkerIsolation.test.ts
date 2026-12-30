import { readFileSync } from 'node:fs';
import path from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import { FakeCaches, startWorker } from './support/serviceWorker';

const serviceWorkerRegistrationScript = readFileSync(
  path.resolve(process.cwd(), 'public/sw-register.js'),
  'utf8',
);

describe('service worker origin isolation', () => {
  it('only removes obsolete caches owned by this app', async () => {
    const caches = new FakeCaches();
    const kept = [
      'ia-explorer-api-v21',
      'ia-explorer-images-v21',
      'ia-explorer-app-cccc',
      'sibling-app-cache',
      'ia-explorer-sibling-v1',
      'unrelated-cache',
    ];
    const obsolete = [
      'internet-archive-explorer-v5',
      'ia-explorer-shell-v13',
      'ia-explorer-api-v20',
      'ia-explorer-images-v20',
      'ia-explorer-static-v17',
      'ia-explorer-app-bbbb',
    ];
    for (const name of [...kept, ...obsolete]) await caches.open(name);
    await startWorker({ caches, release: { version: 'cccc', files: {} } }).send('activate');
    expect(caches.delete.mock.calls.map(([name]) => name).sort()).toEqual(obsolete.sort());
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
});
