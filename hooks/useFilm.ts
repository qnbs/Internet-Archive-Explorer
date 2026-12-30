import { useAtomValue, useSetAtom, useStore } from 'jotai';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFilmVersion } from '@/hooks/useFilmVersion';
import { isPlayingAtom, isReadingAtom, pausePlayerAtom } from '@/store/audioPlayer';
import { finishedFilesAtom, progressAtom } from '@/store/progress';
import { autoplayMediaAtom } from '@/store/settings';
import { logger } from '@/utils/logger';
import type { FilmPart } from '@/utils/mediaUtils';
import { fileToGoOn } from '@/utils/progress';

/** The `<video>` of the details. While it runs, the player is silent, and the other way round. */
const useScreen = () => {
  const mediaRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const isRecordingOn = useAtomValue(isPlayingAtom);
  const isReading = useAtomValue(isReadingAtom);
  const isPlayerOn = isRecordingOn || isReading;
  const pausePlayer = useSetAtom(pausePlayerAtom);
  useEffect(() => {
    if (isPlayerOn) mediaRef.current?.pause();
  }, [isPlayerOn]);

  const start = useCallback(() => {
    mediaRef.current?.play().catch((e) => logger.error('Media play failed:', e));
  }, []);
  const pause = useCallback(() => mediaRef.current?.pause(), []);
  const onPlay = () => {
    pausePlayer();
    setIsPlaying(true);
  };
  const onStop = () => setIsPlaying(false);
  return { mediaRef, isPlaying, start, pause, onPlay, onStop };
};

/** The part to go on with. It stays the same while the find is open, also if its files change. */
const useFirstPart = (identifier: string, parts: readonly FilmPart[]): string | undefined => {
  const store = useStore();
  const first = useRef<{ identifier: string; file: string } | null>(null);
  if (parts.length > 0 && first.current?.identifier !== identifier) {
    const files = parts.map(({ file }) => file);
    const file = fileToGoOn(store.get(progressAtom), identifier, files) ?? files[0];
    first.current = { identifier, file };
  }
  return parts.find(({ file }) => file === first.current?.file)?.url;
};

/** Which part is on. Addresses belong to one find, so another find starts with its own part. */
const usePart = (parts: readonly FilmPart[], firstUrl: string | undefined, start: () => void) => {
  const [chosenUrl, setChosenUrl] = useState<string | null>(null);
  const waitsForUrl = useRef<string | null>(null);
  const indexOf = (wanted: string | null | undefined) =>
    parts.findIndex(({ url }) => url === wanted);
  const index = [indexOf(chosenUrl), indexOf(firstUrl), 0].find((found) => found >= 0) ?? 0;
  const part = parts[index];
  const url = part?.url;
  // The element gets the new address first, and starts afterwards.
  useEffect(() => {
    if (!url || waitsForUrl.current !== url) return;
    waitsForUrl.current = null;
    start();
  }, [url, start]);

  const startPart = (nextUrl: string) => {
    if (nextUrl === url) {
      start();
      return;
    }
    waitsForUrl.current = nextUrl;
    setChosenUrl(nextUrl);
  };
  return { part, next: parts[index + 1], startPart };
};

/** The addresses of the parts that somebody has seen to the end. */
const useSeenUrls = (identifier: string, parts: readonly FilmPart[]): ReadonlySet<string> => {
  // A text, so that nothing is drawn again while the place changes.
  const finished = useAtomValue(useMemo(() => finishedFilesAtom(identifier), [identifier]));
  return useMemo(() => {
    const files = new Set<string>(JSON.parse(finished));
    return new Set(parts.filter(({ file }) => files.has(file)).map(({ url }) => url));
  }, [finished, parts]);
};

/** A film has its own picture and controls, and maybe many parts. */
export const useFilm = (identifier: string, parts: readonly FilmPart[]) => {
  const { onPlay, onStop, ...screen } = useScreen();
  const { part, next, startPart } = usePart(parts, useFirstPart(identifier, parts), screen.start);
  const seenUrls = useSeenUrls(identifier, parts);
  const [endedUrl, setEndedUrl] = useState<string | null>(null);
  /** Counts what was chosen by hand, so that the page goes to the film each time. */
  const [chosenCount, setChosenCount] = useState(0);
  const startsNext = useAtomValue(autoplayMediaAtom);
  const url = part?.url;
  const { src, pickHeight, goOnAtPlace } = useFilmVersion(part, screen.mediaRef, screen.start);

  const mediaEventListeners = {
    onPlay: () => {
      setEndedUrl(null);
      onPlay();
    },
    onPause: onStop,
    // Another part or size was chosen.
    onEmptied: onStop,
    onLoadedMetadata: goOnAtPlace,
    onEnded: () => {
      onStop();
      if (!url) return;
      setEndedUrl(url);
      if (next && startsNext) startPart(next.url);
    },
  };
  const playPart = (nextUrl: string) => {
    setChosenCount((count) => count + 1);
    startPart(nextUrl);
  };
  const hasEnded = endedUrl !== null && endedUrl === url;
  return {
    ...screen,
    mediaEventListeners,
    film: {
      parts,
      part,
      src,
      pickHeight,
      next: hasEnded ? next : undefined,
      seenUrls,
      chosenCount,
      playPart,
    },
  };
};
