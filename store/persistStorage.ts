import { logger } from '@/utils/logger';
import { safeJotaiSyncStorage } from './safeStorage';

/** User data keys stored in IndexedDB (large / quota-sensitive). */
export const PERSIST_INDEXEDDB_KEYS = [
  'app-library-items-v2',
  'app-user-collections-v1',
  'scriptorium-worksets-v2',
  'ai-archive-v1',
  'download-queue-v1',
] as const;

export type PersistIndexedDbKey = (typeof PERSIST_INDEXEDDB_KEYS)[number];

const IDB_KEY_SET = new Set<string>(PERSIST_INDEXEDDB_KEYS);

export const isIndexedDbPersistKey = (key: string): key is PersistIndexedDbKey =>
  IDB_KEY_SET.has(key);

const DB_NAME = 'archive-explorer-persist';
const KV_STORE = 'kv';
const DB_VERSION = 1;

const memoryCache = new Map<string, unknown>();
const indexedDbWriteGenerations = new Map<string, number>();
let nextIndexedDbWriteGeneration = 0;
let dbPromise: Promise<IDBDatabase> | null = null;
let hydratePromise: Promise<void> | null = null;

/** Test-only reset (Vitest isolation). */
export function resetPersistStorageForTests(): void {
  memoryCache.clear();
  indexedDbWriteGenerations.clear();
  hydratePromise = null;
  dbPromise = null;
}

const beginIndexedDbWrite = (key: string): number => {
  const generation = ++nextIndexedDbWriteGeneration;
  indexedDbWriteGenerations.set(key, generation);
  return generation;
};

const isCurrentIndexedDbWrite = (key: string, generation: number): boolean =>
  indexedDbWriteGenerations.get(key) === generation;

const openDb = (): Promise<IDBDatabase> => {
  if (dbPromise) {
    return dbPromise;
  }
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(KV_STORE)) {
        db.createObjectStore(KV_STORE);
      }
    };
  });
  return dbPromise;
};

const idbGet = async (key: string): Promise<unknown | undefined> => {
  const db = await openDb();
  return await new Promise((resolve, reject) => {
    const tx = db.transaction(KV_STORE, 'readonly');
    const store = tx.objectStore(KV_STORE);
    const request = store.get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

const idbPut = async (key: string, value: unknown): Promise<void> => {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(KV_STORE, 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new DOMException('IndexedDB write transaction failed', 'UnknownError'));
    tx.onabort = () =>
      reject(tx.error ?? new DOMException('IndexedDB write transaction aborted', 'AbortError'));
    const request = tx.objectStore(KV_STORE).put(value, key);
    request.onerror = () =>
      reject(request.error ?? new DOMException('IndexedDB write failed', 'UnknownError'));
  });
};

const idbDelete = async (key: string): Promise<void> => {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(KV_STORE, 'readwrite');
    const store = tx.objectStore(KV_STORE);
    const request = store.delete(key);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

const idbClear = async (): Promise<void> => {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(KV_STORE, 'readwrite');
    const store = tx.objectStore(KV_STORE);
    const request = store.clear();
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

const persistIndexedDbValue = (
  key: string,
  value: unknown,
  fallbackRaw: () => string,
  failureMessage: string,
): void => {
  const generation = beginIndexedDbWrite(key);
  void Promise.resolve()
    .then(async () => {
      if (!isCurrentIndexedDbWrite(key, generation)) {
        return;
      }
      await idbPut(key, value);
      if (!isCurrentIndexedDbWrite(key, generation)) {
        return;
      }
      try {
        localStorage.removeItem(key);
      } catch (error) {
        logger.warn(`[Persist] Could not clear localStorage fallback for key "${key}"`, error);
      }
    })
    .catch((error) => {
      logger.warn(failureMessage, error);
      if (!isCurrentIndexedDbWrite(key, generation)) {
        return;
      }
      try {
        localStorage.setItem(key, fallbackRaw());
      } catch (lsError) {
        logger.error(`[Persist] localStorage fallback failed for "${key}"`, lsError);
      }
    });
};

/**
 * Loads IndexedDB-backed keys into memory and migrates legacy localStorage entries.
 * Must complete before React mounts so Jotai reads see migrated data.
 */
export async function hydratePersistStorage(): Promise<void> {
  if (hydratePromise) {
    return hydratePromise;
  }
  hydratePromise = (async () => {
    for (const key of PERSIST_INDEXEDDB_KEYS) {
      let legacyRaw: string | null = null;
      try {
        legacyRaw = localStorage.getItem(key);
      } catch (error) {
        logger.warn(`[Persist] localStorage read failed for key "${key}"`, error);
      }

      // A localStorage copy may be the only copy after an earlier IndexedDB write failed.
      if (legacyRaw !== null) {
        let legacyValue: unknown;
        let isValidLegacy = false;
        try {
          legacyValue = JSON.parse(legacyRaw) as unknown;
          isValidLegacy = true;
        } catch (error) {
          logger.warn(`[Persist] Could not parse localStorage fallback for key "${key}"`, error);
        }

        if (isValidLegacy) {
          memoryCache.set(key, legacyValue);
          try {
            await idbPut(key, legacyValue);
          } catch (error) {
            logger.warn(
              `[Persist] IDB recovery failed for "${key}", keeping localStorage fallback`,
              error,
            );
            continue;
          }
          try {
            localStorage.removeItem(key);
          } catch (error) {
            logger.warn(`[Persist] Could not clear localStorage fallback for key "${key}"`, error);
          }
          continue;
        }
      }

      let fromIdb: unknown;
      try {
        fromIdb = await idbGet(key);
      } catch (error) {
        logger.warn(`[Persist] hydrate failed for key "${key}"`, error);
        continue;
      }

      if (fromIdb !== undefined) {
        memoryCache.set(key, fromIdb);
        if (legacyRaw !== null) {
          try {
            localStorage.removeItem(key);
          } catch (error) {
            logger.warn(`[Persist] Could not clear localStorage fallback for key "${key}"`, error);
          }
        }
      }
    }
  })();
  return hydratePromise;
}

export function readPersistedRaw(key: string): string | null {
  if (isIndexedDbPersistKey(key)) {
    if (memoryCache.has(key)) {
      return JSON.stringify(memoryCache.get(key));
    }
    return localStorage.getItem(key);
  }
  return localStorage.getItem(key);
}

export function writePersistedRaw(key: string, raw: string | null): void {
  if (raw === null) {
    if (isIndexedDbPersistKey(key)) {
      const generation = beginIndexedDbWrite(key);
      memoryCache.delete(key);
      localStorage.removeItem(key);
      void Promise.resolve()
        .then(async () => {
          if (isCurrentIndexedDbWrite(key, generation)) {
            await idbDelete(key);
          }
        })
        .catch((error) => {
          logger.warn(`[Persist] IDB delete failed for "${key}"`, error);
        });
      return;
    }
    localStorage.removeItem(key);
    return;
  }

  if (!isIndexedDbPersistKey(key)) {
    localStorage.setItem(key, raw);
    return;
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    memoryCache.set(key, parsed);
    persistIndexedDbValue(
      key,
      parsed,
      () => raw,
      `[Persist] IDB write failed for "${key}", keeping localStorage fallback`,
    );
  } catch (error) {
    logger.error(`[Persist] Invalid JSON for key "${key}"`, error);
    throw error;
  }
}

/**
 * Persists an IndexedDB-backed key and resolves only once IndexedDB or the
 * localStorage fallback succeeds. Returns `false` if a newer write superseded
 * this commit before completion, and throws if both stores fail.
 */
export async function commitIndexedDbPersistKey(
  key: PersistIndexedDbKey,
  value: unknown,
): Promise<boolean> {
  const generation = beginIndexedDbWrite(key);
  const serialized = JSON.stringify(value);
  try {
    await idbPut(key, value);
    if (!isCurrentIndexedDbWrite(key, generation)) {
      return false;
    }
    memoryCache.set(key, value);
    try {
      localStorage.removeItem(key);
    } catch (error) {
      logger.warn(`[Persist] Could not clear localStorage fallback for key "${key}"`, error);
    }
    return true;
  } catch (idbError) {
    logger.warn(`[Persist] IDB commit failed for "${key}", trying localStorage fallback`, idbError);
  }
  if (!isCurrentIndexedDbWrite(key, generation)) {
    return false;
  }
  localStorage.setItem(key, serialized);
  if (!isCurrentIndexedDbWrite(key, generation)) {
    return false;
  }
  memoryCache.set(key, value);
  return true;
}

/** Clears IndexedDB persist store and in-memory cache (localStorage cleared separately). */
export async function clearIndexedDbPersistStore(): Promise<void> {
  memoryCache.clear();
  for (const key of PERSIST_INDEXEDDB_KEYS) {
    beginIndexedDbWrite(key);
  }
  try {
    await idbClear();
  } catch (error) {
    logger.warn('[Persist] Failed to clear IndexedDB persist store', error);
  }
}

/**
 * Jotai synchronous storage for large persisted atoms (IndexedDB + memory).
 */
export const indexedDbJotaiSyncStorage = {
  getItem: (key: string, initialValue: unknown): unknown => {
    if (!isIndexedDbPersistKey(key)) {
      return safeJotaiSyncStorage.getItem(key, initialValue);
    }
    if (memoryCache.has(key)) {
      return memoryCache.get(key);
    }
    return safeJotaiSyncStorage.getItem(key, initialValue);
  },
  setItem: (key: string, newValue: unknown): void => {
    if (!isIndexedDbPersistKey(key)) {
      safeJotaiSyncStorage.setItem(key, newValue);
      return;
    }
    memoryCache.set(key, newValue);
    persistIndexedDbValue(
      key,
      newValue,
      () => JSON.stringify(newValue),
      `[Persist] IDB set failed for "${key}", localStorage fallback`,
    );
  },
  removeItem: (key: string): void => {
    if (!isIndexedDbPersistKey(key)) {
      safeJotaiSyncStorage.removeItem(key);
      return;
    }
    const generation = beginIndexedDbWrite(key);
    memoryCache.delete(key);
    localStorage.removeItem(key);
    void Promise.resolve()
      .then(async () => {
        if (isCurrentIndexedDbWrite(key, generation)) {
          await idbDelete(key);
        }
      })
      .catch((error) => {
        logger.warn(`[Persist] IDB remove failed for "${key}"`, error);
      });
  },
};
