import { useAtomValue, useSetAtom } from 'jotai';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useFilmVersion } from '@/hooks/useFilmVersion';
import { isPlayingAtom, pausePlayerAtom } from '@/store/audioPlayer';
import { autoplayMediaAtom } from '@/store/settings';
import { logger } from '@/utils/logger';
import type { FilmPart } from '@/utils/mediaUtils';

/** The `<video>` of the details. While it runs, the player is silent, and the other way round. */
const useScreen = () => {
  const mediaRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const isPlayerOn = useAtomValue(isPlayingAtom);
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

/** Which part is on. Addresses belong to one find, so another find starts with its first part. */
const usePart = (parts: readonly FilmPart[], start: () => void) => {
  const [chosenUrl, setChosenUrl] = useState<string | null>(null);
  const waitsForUrl = useRef<string | null>(null);
  const index = Math.max(
    0,
    parts.findIndex(({ url }) => url === chosenUrl),
  );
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

/** A film has its own picture and controls, and maybe many parts. */
export const useFilm = (parts: readonly FilmPart[]) => {
  const { onPlay, onStop, ...screen } = useScreen();
  const { part, next, startPart } = usePart(parts, screen.start);
  const [seenUrls, setSeenUrls] = useState<ReadonlySet<string>>(new Set());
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
      setSeenUrls((before) => new Set(before).add(url));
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
