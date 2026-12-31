import { atom, type Getter } from 'jotai';
import { readPersistedRaw } from './persistStorage';
import { safeAtomWithStorage } from './safeStorage';

/**
 * A stored list of what somebody used, the last one first. Every tab of the app adds to the same
 * list, so each change starts from what is stored and not from what this tab knows.
 */
export const usedList = <Entry extends { usedAt: number }>(
  key: string,
  parse: (stored: unknown) => Entry[] | undefined,
) => {
  const storedAtom = safeAtomWithStorage<unknown>(key, []);
  const listAtom = atom<readonly Entry[]>((get) => parse(get(storedAtom)) ?? []);
  /** The storage is full, so only the memory has everything. */
  const isUnsavedAtom = atom(false);

  /** Undefined if the browser does not let the app store anything. */
  const readStored = (): readonly Entry[] | undefined => {
    try {
      return parse(JSON.parse(readPersistedRaw(key) ?? '[]'));
    } catch {
      return undefined;
    }
  };

  const read = (get: Getter): readonly Entry[] =>
    (get(isUnsavedAtom) ? undefined : readStored()) ?? get(listAtom);

  const changeAtom = atom(
    null,
    (get, set, change: (list: readonly Entry[]) => readonly Entry[]) => {
      const list = change(read(get));
      set(storedAtom, list);
      const stored = readStored();
      const hasArrived = stored?.length === list.length && stored[0]?.usedAt === list[0]?.usedAt;
      set(isUnsavedAtom, !hasArrived);
    },
  );

  return { listAtom, changeAtom };
};
