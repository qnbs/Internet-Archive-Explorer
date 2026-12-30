import { atom, type Getter, type Setter } from 'jotai';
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

/** Whether there is anything to go on with. Changes only rarely, unlike the places. */
export const hasProgressAtom = atom((get) => get(progressAtom).length > 0);

/** Undefined if the browser does not let the app store anything. */
const readStored = (): readonly Progress[] | undefined => {
  try {
    const stored: unknown = JSON.parse(readPersistedRaw(STORAGE_KEY) ?? '[]');
    return progressListSchema.safeParse(stored).data;
  } catch {
    return undefined;
  }
};

/** The storage is full, so only the memory has everything. */
const isUnsavedAtom = atom(false);

/** Another tab may have stored something since this one started. */
const readList = (get: Getter): readonly Progress[] =>
  (get(isUnsavedAtom) ? undefined : readStored()) ?? get(progressAtom);

const write = (set: Setter, list: readonly Progress[]) => {
  set(storedAtom, list);
  const stored = readStored();
  const hasArrived = stored?.length === list.length && stored[0]?.usedAt === list[0]?.usedAt;
  set(isUnsavedAtom, !hasArrived);
};

/** Finds that were removed while they play. They stay forgotten until they start again. */
const forgottenIdsAtom = atom<readonly string[]>([]);

export const rememberAgainAtom = atom(null, (_get, set, identifier: string) =>
  set(forgottenIdsAtom, (ids) =>
    ids.includes(identifier) ? ids.filter((id) => id !== identifier) : ids,
  ),
);

/** Forgets how far somebody got in all files of a find. */
export const removeProgressAtom = atom(null, (get, set, identifier: string) => {
  set(forgottenIdsAtom, (ids) => [...ids, identifier]);
  write(
    set,
    readList(get).filter((entry) => entry.identifier !== identifier),
  );
});

/** The film that starts as soon as its details are open, because somebody wants to go on with it. */
export const filmToStartAtom = atom<string | null>(null);

export const saveProgressAtom = atom(null, (get, set, next: Omit<Progress, 'usedAt'>) => {
  if (get(forgottenIdsAtom).includes(next.identifier)) return;
  write(set, withProgress(readList(get), { ...next, usedAt: Date.now() }));
});

/** The files of a find that were heard or seen to the end, as one text. */
export const finishedFilesAtom = (identifier: string) =>
  atom((get) =>
    JSON.stringify(
      get(progressAtom).flatMap((own) =>
        own.identifier === identifier && own.isFinished ? [own.file] : [],
      ),
    ),
  );
