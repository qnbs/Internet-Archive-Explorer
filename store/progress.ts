import { atom } from 'jotai';
import { type Progress, progressListSchema } from '@/types/progress';
import { withProgress } from '@/utils/progress';
import { usedList } from './usedList';

/**
 * How far somebody got in recordings and films. Everything reads and writes it through this
 * module, so that it can move to another place without touching the player.
 */
export const STORAGE_KEY = 'app-media-progress-v1';

const { listAtom, changeAtom } = usedList<Progress>(
  STORAGE_KEY,
  (stored) => progressListSchema.safeParse(stored).data,
  ({ identifier, file }) => `${identifier}/${file}`,
);

/** The last one used comes first. */
export const progressAtom = listAtom;

/** Whether there is anything to go on with. Changes only rarely, unlike the places. */
export const hasProgressAtom = atom((get) => get(progressAtom).length > 0);

/** Finds that were removed while they play. They stay forgotten until they start again. */
const forgottenIdsAtom = atom<readonly string[]>([]);

export const rememberAgainAtom = atom(null, (_get, set, identifier: string) =>
  set(forgottenIdsAtom, (ids) =>
    ids.includes(identifier) ? ids.filter((id) => id !== identifier) : ids,
  ),
);

/** Forgets how far somebody got in all files of a find. */
export const removeProgressAtom = atom(null, (_get, set, identifier: string) => {
  set(forgottenIdsAtom, (ids) => [...ids, identifier]);
  set(changeAtom, (list) => list.filter((entry) => entry.identifier !== identifier));
});

/** The film that starts as soon as its details are open, because somebody wants to go on with it. */
export const filmToStartAtom = atom<string | null>(null);

export const saveProgressAtom = atom(null, (get, set, next: Omit<Progress, 'usedAt'>) => {
  if (get(forgottenIdsAtom).includes(next.identifier)) return;
  set(changeAtom, (list) => withProgress(list, { ...next, usedAt: Date.now() }));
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
