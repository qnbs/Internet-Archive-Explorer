import { atom } from 'jotai';
import { type Progress, progressListSchema } from '@/types/progress';
import { withProgress } from '@/utils/progress';
import { readPersistedRaw } from './persistStorage';
import { safeAtomWithStorage } from './safeStorage';

/**
 * How far somebody got in recordings and films. Everything reads and writes it through this
 * module, so that it can move to another place without touching the player.
 */
export const STORAGE_KEY = 'app-media-progress-v1';

const storedAtom = safeAtomWithStorage<unknown>(STORAGE_KEY, []);

/** The last one used comes first. */
export const progressAtom = atom<readonly Progress[]>(
  (get) => progressListSchema.safeParse(get(storedAtom)).data ?? [],
);

/** Undefined if the browser does not let the app store anything. */
const readStored = (): readonly Progress[] | undefined => {
  try {
    const stored: unknown = JSON.parse(readPersistedRaw(STORAGE_KEY) ?? '[]');
    return progressListSchema.safeParse(stored).data;
  } catch {
    return undefined;
  }
};

export const saveProgressAtom = atom(null, (get, set, next: Omit<Progress, 'usedAt'>) => {
  // Another tab may have stored something since this one started.
  const list = readStored() ?? get(progressAtom);
  set(storedAtom, withProgress(list, { ...next, usedAt: Date.now() }));
});
