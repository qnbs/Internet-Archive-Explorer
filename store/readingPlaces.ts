import { atom } from 'jotai';
import { type ReadingPlace, readingPlacesSchema } from '@/types/readingPlace';
import { usedList } from './usedList';

export const STORAGE_KEY = 'read-aloud-places';

const { listAtom, changeAtom } = usedList<ReadingPlace>(
  STORAGE_KEY,
  (stored) => readingPlacesSchema.safeParse(stored).data,
  ({ text }) => text,
);

/** The last one used comes first. */
export const readingPlacesAtom = listAtom;

/** Another tab may have a newer version of the text open. Its place stays. */
export const forgetReadingPlaceAtom = atom(
  null,
  (_get, set, { text, version }: Pick<ReadingPlace, 'text' | 'version'>) =>
    set(changeAtom, (list) =>
      list.filter((place) => place.text !== text || place.version !== version),
    ),
);

/** A text has one place. A new version of it takes the place of the old one. */
export const saveReadingPlaceAtom = atom(null, (_get, set, place: Omit<ReadingPlace, 'usedAt'>) =>
  set(changeAtom, (list) => {
    const others = list.filter(({ text }) => text !== place.text);
    return readingPlacesSchema.parse([{ ...place, usedAt: Date.now() }, ...others]);
  }),
);
