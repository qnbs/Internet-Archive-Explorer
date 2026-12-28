import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

type MessageEventLike = {
  origin: string;
  data: unknown;
};

const serviceWorkerScript = readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public/sw.js'),
  'utf8',
);

function sendMessage(origin: string, data: unknown) {
  const listeners = new Map<string, (event: MessageEventLike) => void>();
  const skipWaiting = vi.fn();
  const selfStub = {
    location: { origin: 'https://archive-explorer.example' },
    registration: { scope: 'https://archive-explorer.example/Internet-Archive-Explorer/' },
    addEventListener: (type: string, listener: (event: MessageEventLike) => void) => {
      listeners.set(type, listener);
    },
    skipWaiting,
  };

  runInNewContext(serviceWorkerScript, { URL, self: selfStub });
  listeners.get('message')?.({ origin, data });

  return skipWaiting;
}

describe('service worker messages', () => {
  it('has no background sync that would announce a connection that was never lost', () => {
    expect(serviceWorkerScript).not.toMatch(/addEventListener\('sync'/);
  });

  it('ignores SKIP_WAITING messages from another origin', () => {
    const skipWaiting = sendMessage('https://untrusted.example', { type: 'SKIP_WAITING' });

    expect(skipWaiting).not.toHaveBeenCalled();
  });

  it('accepts the same-origin update message', () => {
    const skipWaiting = sendMessage('https://archive-explorer.example', {
      type: 'SKIP_WAITING',
    });

    expect(skipWaiting).toHaveBeenCalledOnce();
  });
});
