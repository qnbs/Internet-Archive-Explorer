import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hubTrendingCache } from '@/services/cacheService';
import { type ArchiveItemSummary, MediaType } from '@/types';
import { loadPopularFinds, persistPopularFinds } from '@/utils/offlineHubCache';

function createMockIdb() {
  const stores: Record<string, Map<string, unknown>> = {};
  const getStore = (name: string) => {
    if (!stores[name]) stores[name] = new Map();
    return stores[name];
  };

  const fakeDb = {
    objectStoreNames: { contains: (name: string) => Boolean(stores[name]) },
    createObjectStore: (name: string) => {
      if (!stores[name]) stores[name] = new Map();
      return { name };
    },
    transaction: (name: string) => ({
      objectStore: () => ({
        get: (key: string) => {
          const req = {
            result: getStore(name).get(key),
            onsuccess: null as (() => void) | null,
            onerror: null as (() => void) | null,
          };
          queueMicrotask(() => req.onsuccess?.());
          return req;
        },
        put: (value: unknown, key: string) => {
          const req = {
            onsuccess: null as (() => void) | null,
            onerror: null as (() => void) | null,
          };
          queueMicrotask(() => {
            getStore(name).set(key, value);
            req.onsuccess?.();
          });
          return req;
        },
        delete: (key: string) => {
          const req = {
            onsuccess: null as (() => void) | null,
            onerror: null as (() => void) | null,
          };
          queueMicrotask(() => {
            getStore(name).delete(key);
            req.onsuccess?.();
          });
          return req;
        },
        clear: () => {
          const req = {
            onsuccess: null as (() => void) | null,
            onerror: null as (() => void) | null,
          };
          queueMicrotask(() => {
            getStore(name).clear();
            req.onsuccess?.();
          });
          return req;
        },
        getAllKeys: () => {
          const req = {
            result: [...getStore(name).keys()],
            onsuccess: null as (() => void) | null,
            onerror: null as (() => void) | null,
          };
          queueMicrotask(() => req.onsuccess?.());
          return req;
        },
        count: () => {
          const req = {
            result: getStore(name).size,
            onsuccess: null as (() => void) | null,
            onerror: null as (() => void) | null,
          };
          queueMicrotask(() => req.onsuccess?.());
          return req;
        },
      }),
    }),
  };

  return {
    fakeDb,
    stores,
  };
}

const sampleItem: ArchiveItemSummary = {
  identifier: 'test-game',
  title: 'Test Game',
  publicdate: '2020-01-01',
  mediatype: MediaType.Software,
};

describe('offlineHubCache', () => {
  beforeEach(async () => {
    localStorage.clear();
    const { fakeDb } = createMockIdb();
    Object.defineProperty(globalThis, 'indexedDB', {
      value: {
        open: () => {
          const req = {
            result: fakeDb,
            onsuccess: null as (() => void) | null,
            onerror: null as (() => void) | null,
            onupgradeneeded: null as ((ev: { target: { result: typeof fakeDb } }) => void) | null,
          };
          queueMicrotask(() => {
            req.onupgradeneeded?.({ target: { result: fakeDb } });
            req.onsuccess?.();
          });
          return req;
        },
      } as unknown as IDBFactory,
      configurable: true,
    });
    await hubTrendingCache.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps the popular finds for a visit without a connection', async () => {
    expect(await loadPopularFinds()).toBeNull();
    await persistPopularFinds([sampleItem]);
    expect((await loadPopularFinds())?.items).toEqual([sampleItem]);
  });

  it('does not bring back lists that were stored under the earlier name', async () => {
    await hubTrendingCache.set('explore-trending-v1', { savedAt: 1000, items: [sampleItem] });
    expect(await loadPopularFinds()).toBeNull();
  });
});
