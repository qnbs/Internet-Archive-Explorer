import { useAtom, useAtomValue } from 'jotai';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { speak } from '@/services/readAloud';
import { isPlayingAtom, isReadingAtom } from '@/store/audioPlayer';
import { readingSpeedAtom } from '@/store/readAloud';
import { paragraphAt, paragraphsOf, type Stretch, sentencesOf } from '@/utils/spokenText';

interface ReadAloudOptions {
  text: string;
  voice: SpeechSynthesisVoice | undefined;
  language: string | undefined;
}

/** Which piece is said next: a paragraph, and a sentence in it. */
interface Place {
  paragraph: number;
  sentence: number;
}

/**
 * Reads a text aloud with a voice of the device. It belongs to the page that shows the text, and
 * ends with it. Other sound only pauses it, and it never goes on by itself.
 */
export const useReadAloud = ({ text, voice, language }: ReadAloudOptions) => {
  const paragraphs = useMemo(() => paragraphsOf(text), [text]);
  const [isReading, setIsReading] = useAtom(isReadingAtom);
  const isPlayerOn = useAtomValue(isPlayingAtom);
  const speed = useAtomValue(readingSpeedAtom);
  const [isOpen, setIsOpen] = useState(false);
  /** Wanted, but there is no voice yet. Until then other sound goes on. */
  const [isWaiting, setIsWaiting] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [paragraph, setParagraph] = useState(0);
  const [sentence, setSentence] = useState<Stretch | null>(null);
  /** Chosen by hand. A new one each time, so that the voice begins there again. */
  const [wish, setWish] = useState<Place>({ paragraph: 0, sentence: 0 });
  const place = useRef(wish);
  const fulfilled = useRef(wish);

  const close = useCallback(() => {
    setIsReading(false);
    setIsWaiting(false);
    setIsOpen(false);
    setSentence(null);
  }, [setIsReading]);

  // Otherwise it would begin to speak again when the recording is paused.
  useEffect(() => {
    if (!isPlayerOn) return;
    setIsReading(false);
    setIsWaiting(false);
  }, [isPlayerOn, setIsReading]);

  useEffect(() => {
    if (!isReading || !voice) return;
    // After a pause, and with another voice or speed, it goes on with the same sentence.
    if (fulfilled.current !== wish) place.current = wish;
    fulfilled.current = wish;
    let next = place.current;
    const sayNext = (): string | undefined => {
      for (
        ;
        next.paragraph < paragraphs.length;
        next = { paragraph: next.paragraph + 1, sentence: 0 }
      ) {
        const said = sentencesOf(text, paragraphs[next.paragraph], language)[next.sentence];
        if (!said) continue;
        place.current = next;
        setParagraph(next.paragraph);
        setSentence(said);
        next = { ...next, sentence: next.sentence + 1 };
        return text.slice(said.start, said.end);
      }
      return undefined;
    };
    return speak({
      voice,
      rate: speed,
      next: sayNext,
      onEnd: close,
      onFail: () => {
        setIsReading(false);
        setHasFailed(true);
      },
    });
  }, [isReading, voice, speed, wish, paragraphs, text, language, setIsReading, close]);

  useEffect(() => () => setIsReading(false), [setIsReading]);

  const goTo = (index: number, letter = 0) => {
    const target = Math.min(Math.max(index, 0), Math.max(paragraphs.length - 1, 0));
    const stretch = paragraphs[target];
    const sentences = stretch ? sentencesOf(text, stretch, language) : [];
    const first = Math.max(
      sentences.findIndex(({ end }) => end > letter),
      0,
    );
    setWish({ paragraph: target, sentence: first });
    setParagraph(target);
    setSentence(sentences[first] ?? null);
  };
  const play = useCallback(() => {
    setHasFailed(false);
    setIsWaiting(true);
  }, []);
  useEffect(() => {
    if (!isWaiting || !voice) return;
    setIsWaiting(false);
    setIsReading(true);
  }, [isWaiting, voice, setIsReading]);

  return {
    isOpen,
    isReading,
    hasFailed,
    paragraph,
    count: paragraphs.length,
    /** What is said right now, or was said last. */
    sentence,
    startAt: (letter: number) => {
      goTo(paragraphAt(paragraphs, letter), letter);
      setIsOpen(true);
      play();
    },
    play,
    pause: () => setIsReading(false),
    next: () => goTo(paragraph + 1),
    previous: () => goTo(paragraph - 1),
    close,
  };
};
