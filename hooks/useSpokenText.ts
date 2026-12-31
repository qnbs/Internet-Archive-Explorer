import { type RefObject, useEffect, useState } from 'react';
import { useReadAloud } from '@/hooks/useReadAloud';
import { useReadingMark } from '@/hooks/useReadingMark';
import { useReadingPlace } from '@/hooks/useReadingPlace';
import { useReadingVoice } from '@/hooks/useReadingVoice';
import { placeToStart } from '@/utils/textPlaces';

interface SpokenTextOptions {
  /** Under this name the place is remembered. */
  id: string;
  /** Exactly what the element shows. */
  text: string;
  /** As the archive writes it, such as "eng" or "German". */
  language: unknown;
  textRef: RefObject<HTMLElement | null>;
  /** What the text is scrolled in, if that is not the page. */
  boxRef?: RefObject<HTMLElement | null>;
}

/** A text on the page that can be read aloud, for `ReadAloud`. */
export const useSpokenText = ({ id, text, language, textRef, boxRef }: SpokenTextOptions) => {
  const voice = useReadingVoice(language);
  const { savedParagraph, save, forget } = useReadingPlace(id, text);
  const reading = useReadAloud({ ...voice, text, onFinished: forget });
  useReadingMark(textRef, boxRef, reading.sentence);
  /** How often a button was pressed that vanishes then. The next one takes over the focus. */
  const [uses, setUses] = useState(0);

  const { isReading, paragraph } = reading;
  useEffect(() => {
    if (!isReading) return;
    if (paragraph > 0) save(paragraph);
    // At the first paragraph there is nothing to find again, not even an older place.
    else forget();
  }, [isReading, paragraph, save, forget]);

  return {
    ...voice,
    reading,
    uses,
    start: () => {
      if (!textRef.current) return;
      setUses(uses + 1);
      reading.startAt(placeToStart(textRef.current, boxRef?.current ?? null));
    },
    savedParagraph,
    startAtSaved: () => {
      if (savedParagraph === undefined) return;
      setUses(uses + 1);
      reading.startAtParagraph(savedParagraph);
    },
    forgetSaved: () => {
      setUses(uses + 1);
      forget();
    },
  };
};
