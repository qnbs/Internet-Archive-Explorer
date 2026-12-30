import { useStore } from 'jotai';
import { useEffect, useRef } from 'react';
import { progressAtom, rememberAgainAtom, saveProgressAtom } from '@/store/progress';
import { findProgress, isNearEnd, startOf } from '@/utils/progress';

const SAVE_EVERY_MS = 5000;

const MEDIA_EVENTS = [
  'loadedmetadata',
  'play',
  'seeking',
  'timeupdate',
  'pause',
  'ended',
  'emptied',
];

interface Tracker {
  placeOf: () => number;
  begin: () => void;
  save: (position: number, length: number, isEnded: boolean) => void;
}

/** Follows one file in the element. Returns what ends that. */
const follow = (media: HTMLMediaElement, { placeOf, begin, save }: Tracker): (() => void) => {
  /** The element has this file, and not the one before or none yet. */
  let isLoaded = media.readyState > 0;
  /** From here on the element knows the place better than the store. */
  let hasPlace = false;
  let latest: { position: number; length: number } | null = null;
  let savedAt = 0;

  const saveLatest = (isEnded = false) => {
    if (!latest) return;
    save(latest.position, latest.length, isEnded);
    latest = null;
    savedAt = Date.now();
  };
  // Only for whoever wants to see or hear it: going there loads data.
  const isWaitingForPlace = () => [!hasPlace, isLoaded, !media.paused].every(Boolean);
  const goToPlace = () => {
    if (!isWaitingForPlace()) return;
    hasPlace = true;
    const place = placeOf();
    if (place > 0) media.currentTime = place;
  };
  const note = () => {
    if (!isLoaded || !hasPlace) return;
    const { currentTime: position, duration: length } = media;
    // A live stream has no end.
    if (Number.isFinite(length)) latest = { position: Math.min(position, length), length };
  };
  const on: Record<string, () => void> = {
    loadedmetadata: () => {
      isLoaded = true;
      goToPlace();
    },
    play: () => {
      begin();
      goToPlace();
    },
    seeking: () => {
      if (isLoaded) hasPlace = true;
    },
    timeupdate: () => {
      note();
      if (Date.now() - savedAt >= SAVE_EVERY_MS) saveLatest();
    },
    pause: () => {
      note();
      saveLatest();
    },
    ended: () => {
      note();
      saveLatest(true);
    },
    // Another address, for example another size of the same film.
    emptied: () => {
      isLoaded = false;
    },
  };
  const handle = (event: Event) => on[event.type]?.();
  const leave = () => saveLatest();
  for (const name of MEDIA_EVENTS) media.addEventListener(name, handle);
  document.addEventListener('visibilitychange', leave);
  window.addEventListener('pagehide', leave);
  return () => {
    for (const name of MEDIA_EVENTS) media.removeEventListener(name, handle);
    document.removeEventListener('visibilitychange', leave);
    window.removeEventListener('pagehide', leave);
    saveLatest();
  };
};

/**
 * Remembers the place in a recording or film, and goes on there when it starts. `isSkipped` says
 * that it is only the next one in a row.
 */
export const useMediaProgress = (
  media: HTMLMediaElement | null,
  identifier: string,
  /** Empty as long as there is none. */
  file: string,
  isSkipped = false,
) => {
  const store = useStore();
  const isSkippedRef = useRef(isSkipped);
  isSkippedRef.current = isSkipped;
  useEffect(() => {
    if (!media || !file) return;
    const own = { identifier, file };
    return follow(media, {
      placeOf: () => startOf(findProgress(store.get(progressAtom), own), isSkippedRef.current),
      begin: () => store.set(rememberAgainAtom, identifier),
      save: (position, length, isEnded) =>
        store.set(saveProgressAtom, {
          ...own,
          position,
          length,
          isFinished: isEnded || isNearEnd(position, length),
        }),
    });
  }, [media, identifier, file, store]);
};
