import { useAtomValue, useSetAtom } from 'jotai';
import { useCallback, useMemo } from 'react';
import {
  forgetReadingPlaceAtom,
  readingPlacesAtom,
  saveReadingPlaceAtom,
} from '@/store/readingPlaces';
import { versionOf } from '@/utils/textVersion';

/** The paragraph up to which a text was read aloud, as long as the text is still the same. */
export const useReadingPlace = (id: string, text: string) => {
  const version = useMemo(() => versionOf(text), [text]);
  const places = useAtomValue(readingPlacesAtom);
  const save = useSetAtom(saveReadingPlaceAtom);
  const forget = useSetAtom(forgetReadingPlaceAtom);
  const own = places.find((place) => place.text === id && place.version === version);
  return {
    savedParagraph: own?.paragraph,
    save: useCallback(
      (paragraph: number) => save({ text: id, version, paragraph }),
      [save, id, version],
    ),
    forget: useCallback(() => forget({ text: id, version }), [forget, id, version]),
  };
};
