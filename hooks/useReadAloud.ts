import { useAtomValue, useSetAtom } from 'jotai';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { speak } from '@/services/readAloud';
import {
  awaitVoiceAtom,
  isPlayingAtom,
  readerAtom,
  startReaderAtom,
  stopReaderAtom,
} from '@/store/audioPlayer';
import { readingSpeedAtom } from '@/store/readAloud';
import { endSleepAtom } from '@/store/sleepTimer';
import {
  type Piece,
  paragraphAt,
  paragraphsOf,
  type Stretch,
  sentencesOf,
} from '@/utils/spokenText';

interface ReadAloudOptions {
  text: string;
  voice: SpeechSynthesisVoice | undefined;
  /** The browser is still looking for voices, or there is one to choose. */
  isVoiceToCome: boolean;
  language: string | undefined;
  /** The text was read to its end. */
  onFinished: () => void;
}

/** Which piece is said next: a paragraph, and a sentence in it. */
interface Place {
  paragraph: number;
  sentence: number;
}

/** Where the sentence of this piece begins. */
const beginningOf = (pieces: readonly Piece[], { paragraph, sentence }: Place): Place => {
  let first = sentence;
  while (pieces[first]?.isContinued) first -= 1;
  return { paragraph, sentence: first };
};

/** The paragraphs of a text, and the sentences of each. */
const useSentences = (text: string, language: string | undefined) => {
  const paragraphs = useMemo(() => paragraphsOf(text), [text]);
  // To divide a long paragraph takes time, and every sentence of it asks.
  const sentencesIn = useMemo(() => {
    let known: { index: number; sentences: Piece[] } | undefined;
    return (index: number): Piece[] => {
      if (known?.index !== index) {
        const stretch = paragraphs[index];
        known = { index, sentences: stretch ? sentencesOf(text, stretch, language) : [] };
      }
      return known.sentences;
    };
  }, [text, paragraphs, language]);
  return { paragraphs, sentencesIn };
};

/** Where in the text it is, and what is said next. */
const usePlace = (text: string, language: string | undefined) => {
  const { paragraphs, sentencesIn } = useSentences(text, language);
  const [paragraph, setParagraph] = useState(0);
  const [sentence, setSentence] = useState<Stretch | null>(null);
  /** Chosen by hand. A new one each time, so that the voice begins there again. */
  const [wish, setWish] = useState<Place>({ paragraph: 0, sentence: 0 });
  const place = useRef(wish);
  const fulfilled = useRef(wish);

  /**
   * Returns what hands out one sentence after the other. `mayGoOn` is asked between two of them: not
   * before the first, not within a long one, and not after the last.
   */
  const goOn = useCallback(
    (mayGoOn: () => boolean) => {
      // After a pause, and with another voice or speed, it goes on with the same sentence.
      if (fulfilled.current !== wish) place.current = wish;
      fulfilled.current = wish;
      let next = place.current;
      let mayBegin = () => true;
      return (): string | null | undefined => {
        while (next.paragraph < paragraphs.length && !sentencesIn(next.paragraph)[next.sentence]) {
          next = { paragraph: next.paragraph + 1, sentence: 0 };
        }
        const said = sentencesIn(next.paragraph)[next.sentence];
        if (!said) return undefined;
        if (!said.isContinued && !mayBegin()) {
          // Whoever comes back hears the whole last sentence again.
          place.current = beginningOf(sentencesIn(place.current.paragraph), place.current);
          return null;
        }
        mayBegin = mayGoOn;
        place.current = next;
        setParagraph(next.paragraph);
        setSentence(said);
        next = { ...next, sentence: next.sentence + 1 };
        return text.slice(said.start, said.end);
      };
    },
    [wish, paragraphs, sentencesIn, text],
  );

  const goTo = (index: number, letter = 0) => {
    const target = Math.min(Math.max(index, 0), Math.max(paragraphs.length - 1, 0));
    const sentences = sentencesIn(target);
    const first = Math.max(
      sentences.findIndex(({ end }) => end > letter),
      0,
    );
    setWish({ paragraph: target, sentence: first });
    setParagraph(target);
    setSentence(sentences[first] ?? null);
  };

  return {
    paragraph,
    count: paragraphs.length,
    sentence,
    goOn,
    goTo,
    goToLetter: (letter: number) => goTo(paragraphAt(paragraphs, letter), letter),
    unmark: useCallback(() => setSentence(null), []),
  };
};

/** The right to speak, which only one of all readers on the page has. */
const useClaim = () => {
  const id = useId();
  const reader = useAtomValue(readerAtom);
  const awaitVoice = useSetAtom(awaitVoiceAtom);
  const startReader = useSetAtom(startReaderAtom);
  const stopReader = useSetAtom(stopReaderAtom);
  const own = reader?.id === id ? reader : null;
  return {
    isWaiting: own?.isWaiting === true,
    isReading: own?.isWaiting === false,
    wait: useCallback(() => awaitVoice(id), [awaitVoice, id]),
    start: useCallback(() => startReader(id), [startReader, id]),
    pause: useCallback(() => stopReader(id), [stopReader, id]),
  };
};

/** Begins once there is a voice, and ends for other sound and with the page. */
const useReader = (hasVoice: boolean, isVoiceToCome: boolean) => {
  const { isWaiting, isReading, wait, start, pause } = useClaim();
  const isPlayerOn = useAtomValue(isPlayingAtom);

  // Otherwise it would begin to speak again when the recording is paused.
  useEffect(() => {
    if (isPlayerOn) pause();
  }, [isPlayerOn, pause]);
  useEffect(() => {
    if (isWaiting && hasVoice) start();
  }, [isWaiting, hasVoice, start]);
  // A voice that somebody installs much later does not begin by itself.
  useEffect(() => {
    if (isWaiting && !isVoiceToCome) pause();
  }, [isWaiting, isVoiceToCome, pause]);
  useEffect(() => pause, [pause]);

  return { isReading, pause, wait };
};

/**
 * Reads a text aloud with a voice of the device. It belongs to the page that shows the text, and
 * ends with it. Other sound only pauses it, and it never goes on by itself.
 */
export const useReadAloud = ({
  text,
  voice,
  isVoiceToCome,
  language,
  onFinished,
}: ReadAloudOptions) => {
  const { paragraph, count, sentence, goOn, goTo, goToLetter, unmark } = usePlace(text, language);
  const { isReading, pause, wait } = useReader(voice !== undefined, isVoiceToCome);
  const speed = useAtomValue(readingSpeedAtom);
  const endSleep = useSetAtom(endSleepAtom);
  const [isOpen, setIsOpen] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  const close = useCallback(() => {
    pause();
    setIsOpen(false);
    unmark();
  }, [pause, unmark]);

  // Another voice or speed begins the sentence again, which is not a new start for the sleep timer.
  const startedAt = useRef(0);
  useEffect(() => {
    if (isReading) startedAt.current = Date.now();
  }, [isReading]);

  useEffect(() => {
    if (!isReading || !voice) return;
    return speak({
      voice,
      rate: speed,
      next: goOn(() => !endSleep(startedAt.current)),
      onEnd: () => {
        close();
        onFinished();
      },
      onRest: pause,
      onFail: () => {
        pause();
        setHasFailed(true);
      },
    });
  }, [isReading, voice, speed, goOn, endSleep, close, pause, onFinished]);

  const play = useCallback(() => {
    setHasFailed(false);
    wait();
  }, [wait]);

  const open = (goToPlace: () => void) => {
    goToPlace();
    setIsOpen(true);
    play();
  };

  return {
    isOpen,
    isReading,
    hasFailed,
    paragraph,
    count,
    /** What is said right now, or was said last. */
    sentence,
    startAt: (letter: number) => open(() => goToLetter(letter)),
    startAtParagraph: (index: number) => open(() => goTo(index)),
    play,
    pause,
    next: () => goTo(paragraph + 1),
    previous: () => goTo(paragraph - 1),
    close,
  };
};
