import type { RefObject } from 'react';
import { useReadAloud } from '@/hooks/useReadAloud';
import { useReadingMark } from '@/hooks/useReadingMark';
import { useReadingVoice } from '@/hooks/useReadingVoice';
import { placeToStart } from '@/utils/textPlaces';

interface SpokenTextOptions {
  /** Exactly what the element shows. */
  text: string;
  /** As the archive writes it, such as "eng" or "German". */
  language: unknown;
  textRef: RefObject<HTMLElement | null>;
  /** What the text is scrolled in, if that is not the page. */
  boxRef?: RefObject<HTMLElement | null>;
}

/** A text on the page that can be read aloud, for `ReadAloud`. */
export const useSpokenText = ({ text, language, textRef, boxRef }: SpokenTextOptions) => {
  const voice = useReadingVoice(language);
  const reading = useReadAloud({ text, voice: voice.voice, language: voice.language });
  useReadingMark(textRef, boxRef, reading.sentence);

  const start = () => {
    if (textRef.current) reading.startAt(placeToStart(textRef.current, boxRef?.current ?? null));
  };
  return { ...voice, reading, start };
};
