import { type RefObject, useEffect, useLayoutEffect } from 'react';
import type { Stretch } from '@/utils/spokenText';
import { keepInSight, markRange, rangeOf } from '@/utils/textPlaces';

/** Marks in a text what is read aloud, and scrolls its box along, or the page if it has none. */
export const useReadingMark = (
  textRef: RefObject<HTMLElement | null>,
  boxRef: RefObject<HTMLElement | null> | undefined,
  sentence: Stretch | null,
): void => {
  useEffect(() => {
    const range = sentence && textRef.current && rangeOf(textRef.current, sentence);
    if (range) keepInSight(range, boxRef?.current ?? null);
  }, [sentence, textRef, boxRef]);
  // After every change, because the marks of a search divide the text anew.
  useLayoutEffect(() => {
    if (!sentence || !textRef.current) return;
    markRange(rangeOf(textRef.current, sentence));
    return () => markRange(null);
  });
};
