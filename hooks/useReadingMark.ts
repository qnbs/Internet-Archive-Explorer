import { type RefObject, useEffect, useLayoutEffect } from 'react';
import type { Stretch } from '@/utils/spokenText';
import { keepInSight, markRange, rangeOf } from '@/utils/textPlaces';

/** Marks in a text what is read aloud, and scrolls its box along. */
export const useReadingMark = (
  textRef: RefObject<HTMLElement | null>,
  boxRef: RefObject<HTMLElement | null>,
  sentence: Stretch | null,
): void => {
  useEffect(() => {
    const range = sentence && textRef.current && rangeOf(textRef.current, sentence);
    if (range && boxRef.current) keepInSight(range, boxRef.current);
  }, [sentence, textRef, boxRef]);
  // After every change, because the marks of a search divide the text anew.
  useLayoutEffect(() => {
    if (!sentence || !textRef.current) return;
    markRange(rangeOf(textRef.current, sentence));
    return () => markRange(null);
  });
};
