import { atom } from 'jotai';
import { type ReadingPlace, readingPlacesSchema } from '@/types/readingPlace';
import { readPersistedRaw } from './persistStorage';
import { safeAtomWithStorage } from './safeStorage';

export const STORAGE_KEY = 'read-aloud-places';

const storedAtom = safeAtomWithStorage<unknown>(STORAGE_KEY, []);

/** The last one used comes first. */
export const readingPlacesAtom = atom<readonly ReadingPlace[]>(
  (get) => readingPlacesSchema.safeParse(get(storedAtom)).data ?? [],
);

/** Another tab may have stored something since this one started. */
const readStored = (): readonly ReadingPlace[] | undefined => {
  try {
    return readingPlacesSchema.safeParse(JSON.parse(readPersistedRaw(STORAGE_KEY) ?? 'null')).data;
  } catch {
    return undefined;
  }
};

export const forgetReadingPlaceAtom = atom(null, (get, set, text: string) => {
  const list = readStored() ?? get(readingPlacesAtom);
  set(
    storedAtom,
    list.filter((place) => place.text !== text),
  );
});

/** A text has one place. A new version of it takes the place of the old one. */
export const saveReadingPlaceAtom = atom(null, (get, set, place: Omit<ReadingPlace, 'usedAt'>) => {
  const list = readStored() ?? get(readingPlacesAtom);
  const others = list.filter(({ text }) => text !== place.text);
  set(storedAtom, readingPlacesSchema.parse([{ ...place, usedAt: Date.now() }, ...others]));
});
