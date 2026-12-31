import { atom, type Getter } from 'jotai';
import { readPersistedRaw } from './persistStorage';
import { safeAtomWithStorage } from './safeStorage';

interface Used {
  usedAt: number;
}
type List<Entry> = readonly Entry[];

const isSame = (a?: Used, b?: Used) => a?.usedAt === b?.usedAt;

/** What this tab could not store, on top of what is stored now. `before` was stored back then. */
const merge = <Entry extends Used>(
  keyOf: (entry: Entry) => string,
  [before, own, now]: List<Entry>[],
): Entry[] => {
  const [old, mine, theirs] = [before, own, now].map(
    (list) => new Map(list.map((entry) => [keyOf(entry), entry])),
  );
  return [...new Map([...theirs, ...mine]).keys()].flatMap((key) => {
    const [was, here, there] = [old.get(key), mine.get(key), theirs.get(key)];
    if (isSame(there, was)) return here ?? [];
    if (isSame(here, was) || !here) return there ?? [];
    return there && there.usedAt > here.usedAt ? there : here;
  });
};

/**
 * A stored list of what somebody used, the last one first. Every tab of the app adds to the same
 * list, so each change starts from what is stored and not from what this tab knows.
 */
export const usedList = <Entry extends Used>(
  key: string,
  parse: (stored: unknown) => Entry[] | undefined,
  keyOf: (entry: Entry) => string,
) => {
  const storedAtom = safeAtomWithStorage<unknown>(key, []);
  const listAtom = atom<List<Entry>>((get) => parse(get(storedAtom)) ?? []);
  /** What is stored instead of the list, if the storage is full. */
  const staleAtom = atom<List<Entry> | null>(null);

  /** Undefined if the browser does not let the app store anything. */
  const readStored = (): List<Entry> | undefined => {
    try {
      return parse(JSON.parse(readPersistedRaw(key) ?? '[]'));
    } catch {
      return undefined;
    }
  };

  const read = (get: Getter): List<Entry> => {
    const [own, now, before] = [get(listAtom), readStored(), get(staleAtom)];
    if (!now) return own;
    return before ? (parse(merge(keyOf, [before, own, now])) ?? own) : now;
  };

  const changeAtom = atom(null, (get, set, change: (list: List<Entry>) => List<Entry>) => {
    const list = change(read(get));
    set(storedAtom, list);
    const stored = readStored() ?? [];
    const hasArrived =
      stored.length === list.length && get(listAtom).every((own, at) => isSame(own, stored[at]));
    set(staleAtom, hasArrived ? null : stored);
  });

  return { listAtom, changeAtom };
};
