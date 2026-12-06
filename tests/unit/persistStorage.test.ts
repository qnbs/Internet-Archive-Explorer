import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/utils/logger', () => ({
  logger: {
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    info: vi.fn(),
  },
}));

type StoreRecord = Record<string, unknown>;

type MockTransactionController = {
  error: DOMException | null;
  oncomplete: (() => void) | null;
  onerror: (() => void) | null;
  onabort: (() => void) | null;
  setRollback: (rollback: () => void) => void;
  complete: () => void;
  abort: () => void;
};

type MockRequestOptions = {
  result?: unknown;
  shouldFail?: boolean;
  deferFailure?: boolean;
  transaction?: MockTransactionController;
  abortAfterSuccess?: boolean;
  deferCommit?: boolean;
};

const createIdbMock = () => {
  const stores = new Map<string, StoreRecord>();
  let failPuts = false;
  let deferNextPut = false;
  let deferNextPutCommit = false;
  let abortNextPut = false;
  let deferredPutFailure: (() => void) | null = null;
  let deferredPutCommit: (() => void) | null = null;

  class MockRequest {
    result: unknown;
    error: DOMException | null = null;
    onsuccess: (() => void) | null = null;
    onerror: (() => void) | null = null;

    constructor({
      result,
      shouldFail = false,
      deferFailure = false,
      transaction,
      abortAfterSuccess = false,
      deferCommit = false,
    }: MockRequestOptions = {}) {
      this.result = result;
      if (deferFailure) {
        deferredPutFailure = () => {
          this.error = new DOMException('IndexedDB write failed', 'QuotaExceededError');
          this.onerror?.();
          transaction?.abort();
        };
        return;
      }
      queueMicrotask(() => {
        if (shouldFail) {
          this.error = new DOMException('IndexedDB write failed', 'QuotaExceededError');
          this.onerror?.();
          transaction?.abort();
        } else {
          this.onsuccess?.();
          if (abortAfterSuccess) {
            transaction?.abort();
          } else if (deferCommit) {
            deferredPutCommit = () => transaction?.complete();
          } else {
            transaction?.complete();
          }
        }
      });
    }
  }

  class MockTransaction implements MockTransactionController {
    error: DOMException | null = null;
    oncomplete: (() => void) | null = null;
    onerror: (() => void) | null = null;
    onabort: (() => void) | null = null;
    private rollback: (() => void) | null = null;

    constructor(private readonly storeName: string) {}

    objectStore(_name: string) {
      return new MockObjectStore(this.storeName, this);
    }

    setRollback(rollback: () => void) {
      this.rollback = rollback;
    }

    complete() {
      this.oncomplete?.();
    }

    abort() {
      this.error = new DOMException('IndexedDB transaction aborted', 'AbortError');
      this.rollback?.();
      this.onabort?.();
    }
  }

  class MockObjectStore {
    constructor(
      private readonly name: string,
      private readonly transaction: MockTransactionController,
    ) {}

    get(key: string) {
      return new MockRequest({
        result: stores.get(this.name)?.[key],
        transaction: this.transaction,
      });
    }

    put(value: unknown, key: string) {
      if (deferNextPut) {
        deferNextPut = false;
        return new MockRequest({
          shouldFail: true,
          deferFailure: true,
          transaction: this.transaction,
        });
      }
      if (failPuts) {
        return new MockRequest({ shouldFail: true, transaction: this.transaction });
      }
      const shouldAbort = abortNextPut;
      abortNextPut = false;
      const shouldDeferCommit = deferNextPutCommit;
      deferNextPutCommit = false;
      const bucket = stores.get(this.name) ?? {};
      const previousValue = bucket[key];
      if (shouldAbort) {
        this.transaction.setRollback(() => {
          if (previousValue === undefined) {
            delete bucket[key];
          } else {
            bucket[key] = previousValue;
          }
        });
      }
      bucket[key] = value;
      stores.set(this.name, bucket);
      return new MockRequest({
        transaction: this.transaction,
        abortAfterSuccess: shouldAbort,
        deferCommit: shouldDeferCommit,
      });
    }

    delete(key: string) {
      const bucket = stores.get(this.name);
      if (bucket) {
        delete bucket[key];
      }
      return new MockRequest({ transaction: this.transaction });
    }

    clear() {
      stores.set(this.name, {});
      return new MockRequest({ transaction: this.transaction });
    }
  }

  class MockDb {
    objectStoreNames = { contains: (name: string) => stores.has(name) || name === 'kv' };

    transaction(storeName: string) {
      if (!stores.has(storeName)) {
        stores.set(storeName, {});
      }
      return new MockTransaction(storeName);
    }
  }

  const open = vi.fn((_name: string, _version?: number) => {
    const request = new MockRequest({ result: new MockDb() }) as MockRequest & {
      onupgradeneeded: (() => void) | null;
    };
    request.onupgradeneeded = null;
    queueMicrotask(() => request.onupgradeneeded?.());
    return request;
  });

  return {
    open,
    stores,
    setFailPuts: (shouldFail: boolean) => {
      failPuts = shouldFail;
    },
    setDeferNextPut: () => {
      deferNextPut = true;
    },
    setDeferNextPutCommit: () => {
      deferNextPutCommit = true;
    },
    hasDeferredPutCommit: () => deferredPutCommit !== null,
    commitDeferredPut: () => {
      const commit = deferredPutCommit;
      deferredPutCommit = null;
      commit?.();
    },
    setAbortNextPut: () => {
      abortNextPut = true;
    },
    hasDeferredPut: () => deferredPutFailure !== null,
    failDeferredPut: () => {
      const fail = deferredPutFailure;
      deferredPutFailure = null;
      fail?.();
    },
  };
};

describe('persistStorage', () => {
  let originalIndexedDB: IDBFactory | undefined;
  let idbMock: ReturnType<typeof createIdbMock>;

  beforeEach(async () => {
    localStorage.clear();
    vi.resetModules();
    const mod = await import('@/store/persistStorage');
    mod.resetPersistStorageForTests();
    originalIndexedDB = globalThis.indexedDB;
    idbMock = createIdbMock();
    Object.defineProperty(globalThis, 'indexedDB', {
      configurable: true,
      value: { open: idbMock.open },
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'indexedDB', {
      configurable: true,
      value: originalIndexedDB,
    });
  });

  it('hydrates from localStorage into IndexedDB and clears legacy keys', async () => {
    const library = { 'item-1': { identifier: 'item-1', title: 'A' } };
    localStorage.setItem('app-library-items-v2', JSON.stringify(library));

    const { hydratePersistStorage, readPersistedRaw } = await import('@/store/persistStorage');
    await hydratePersistStorage();

    expect(localStorage.getItem('app-library-items-v2')).toBeNull();
    expect(JSON.parse(readPersistedRaw('app-library-items-v2') || '{}')).toEqual(library);
  });

  it('prefers a newer localStorage fallback over a stale IndexedDB value', async () => {
    const key = 'app-library-items-v2';
    const staleLibrary = { 'item-old': { identifier: 'item-old', title: 'Old' } };
    const recoveredLibrary = { 'item-new': { identifier: 'item-new', title: 'New' } };
    idbMock.stores.set('kv', { [key]: staleLibrary });
    localStorage.setItem(key, JSON.stringify(recoveredLibrary));

    const { hydratePersistStorage, readPersistedRaw } = await import('@/store/persistStorage');
    await hydratePersistStorage();

    expect(JSON.parse(readPersistedRaw(key) || '{}')).toEqual(recoveredLibrary);
    expect(idbMock.stores.get('kv')?.[key]).toEqual(recoveredLibrary);
    expect(localStorage.getItem(key)).toBeNull();
  });

  it('keeps the localStorage fallback when IndexedDB recovery fails', async () => {
    const key = 'app-library-items-v2';
    const staleLibrary = { 'item-old': { identifier: 'item-old', title: 'Old' } };
    const recoveredLibrary = { 'item-new': { identifier: 'item-new', title: 'New' } };
    idbMock.stores.set('kv', { [key]: staleLibrary });
    idbMock.setFailPuts(true);
    localStorage.setItem(key, JSON.stringify(recoveredLibrary));

    const { hydratePersistStorage, readPersistedRaw } = await import('@/store/persistStorage');
    const { logger } = await import('@/utils/logger');
    vi.clearAllMocks();
    await hydratePersistStorage();

    expect(JSON.parse(readPersistedRaw(key) || '{}')).toEqual(recoveredLibrary);
    expect(idbMock.stores.get('kv')?.[key]).toEqual(staleLibrary);
    expect(localStorage.getItem(key)).toBe(JSON.stringify(recoveredLibrary));
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('IDB recovery failed'),
      expect.anything(),
    );
  });

  it('keeps the recovery fallback until the IndexedDB transaction commits', async () => {
    const key = 'app-library-items-v2';
    const staleLibrary = { 'item-old': { identifier: 'item-old', title: 'Old' } };
    const recoveredLibrary = { 'item-new': { identifier: 'item-new', title: 'New' } };
    idbMock.stores.set('kv', { [key]: staleLibrary });
    idbMock.setAbortNextPut();
    localStorage.setItem(key, JSON.stringify(recoveredLibrary));

    const { hydratePersistStorage, readPersistedRaw } = await import('@/store/persistStorage');
    const { logger } = await import('@/utils/logger');
    await hydratePersistStorage();

    expect(JSON.parse(readPersistedRaw(key) || '{}')).toEqual(recoveredLibrary);
    expect(idbMock.stores.get('kv')?.[key]).toEqual(staleLibrary);
    expect(localStorage.getItem(key)).toBe(JSON.stringify(recoveredLibrary));
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('IDB recovery failed'),
      expect.anything(),
    );
  });

  it('retains an existing fallback while a replacement write is pending', async () => {
    const key = 'app-library-items-v2';
    const previousLibrary = { 'item-old': { identifier: 'item-old', title: 'Old' } };
    const nextLibrary = { 'item-new': { identifier: 'item-new', title: 'New' } };
    const previousRaw = JSON.stringify(previousLibrary);
    const { hydratePersistStorage, writePersistedRaw } = await import('@/store/persistStorage');
    await hydratePersistStorage();
    localStorage.setItem(key, previousRaw);
    idbMock.setDeferNextPutCommit();

    writePersistedRaw(key, JSON.stringify(nextLibrary));
    await vi.waitFor(() => expect(idbMock.hasDeferredPutCommit()).toBe(true));

    expect(localStorage.getItem(key)).toBe(previousRaw);
    idbMock.commitDeferredPut();
    await vi.waitFor(() => expect(localStorage.getItem(key)).toBeNull());
    expect(idbMock.stores.get('kv')?.[key]).toEqual(nextLibrary);
  });

  it('does not write a stale fallback after a newer IndexedDB write starts', async () => {
    const key = 'app-library-items-v2';
    const oldLibrary = { 'item-old': { identifier: 'item-old', title: 'Old' } };
    const newLibrary = { 'item-new': { identifier: 'item-new', title: 'New' } };
    const { hydratePersistStorage, readPersistedRaw, writePersistedRaw } = await import(
      '@/store/persistStorage'
    );
    const { logger } = await import('@/utils/logger');
    await hydratePersistStorage();
    vi.clearAllMocks();
    idbMock.setDeferNextPut();

    writePersistedRaw(key, JSON.stringify(oldLibrary));
    await vi.waitFor(() => expect(idbMock.hasDeferredPut()).toBe(true));

    writePersistedRaw(key, JSON.stringify(newLibrary));
    await vi.waitFor(() => expect(idbMock.stores.get('kv')?.[key]).toEqual(newLibrary));
    idbMock.failDeferredPut();
    await vi.waitFor(() =>
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('IDB write failed'),
        expect.anything(),
      ),
    );

    expect(localStorage.getItem(key)).toBeNull();
    expect(JSON.parse(readPersistedRaw(key) || '{}')).toEqual(newLibrary);
  });

  it('writePersistedRaw stores large keys in memory after hydrate', async () => {
    const { hydratePersistStorage, writePersistedRaw, readPersistedRaw } = await import(
      '@/store/persistStorage'
    );
    await hydratePersistStorage();

    writePersistedRaw('ai-archive-v1', JSON.stringify([{ id: 'x' }]));
    expect(readPersistedRaw('ai-archive-v1')).toContain('"id":"x"');
    expect(localStorage.getItem('ai-archive-v1')).toBeNull();
  });
});
