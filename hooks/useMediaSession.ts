import { useEffect, useRef } from 'react';
import { type CoverAddress, coverAddresses, isArchiveTemple } from '@/utils/imageUtils';

const SECONDS_BACK = 15;
const SECONDS_ON = 30;

export interface NowPlaying {
  identifier: string;
  title: string;
  creator?: string | string[];
  /** What it is a part of. */
  album: string;
}

export interface SessionButtons {
  play: () => void;
  pause: () => void;
  /** Missing if there is nothing to go to. */
  next?: () => void;
  previous?: () => void;
}

/** The page has only one lock screen, and what started last has it. */
let shown: HTMLMediaElement | null = null;

const ACTIONS: readonly MediaSessionAction[] = [
  'play',
  'pause',
  'nexttrack',
  'previoustrack',
  'seekbackward',
  'seekforward',
  'seekto',
];

const setHandler = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
  try {
    navigator.mediaSession.setActionHandler(action, handler);
  } catch {
    // Not every browser knows every button. The others stay.
  }
};

const goTo = (media: HTMLMediaElement, seconds: number) => {
  const end = Number.isFinite(media.duration) ? media.duration : Number.POSITIVE_INFINITY;
  media.currentTime = Math.min(Math.max(seconds, 0), end);
};

const showPlace = (media: HTMLMediaElement) => {
  navigator.mediaSession.playbackState = media.paused ? 'paused' : 'playing';
  const { duration, playbackRate, currentTime } = media;
  // Unknown before the file is there, and a live stream has no end.
  const hasLength = Number.isFinite(duration) && duration > 0;
  navigator.mediaSession.setPositionState?.(
    hasLength ? { duration, playbackRate, position: Math.min(currentTime, duration) } : undefined,
  );
};

const showButtons = (
  media: HTMLMediaElement,
  buttons: () => SessionButtons,
  { hasNext, hasPrevious }: { hasNext: boolean; hasPrevious: boolean },
) => {
  const handlers: Partial<Record<MediaSessionAction, MediaSessionActionHandler>> = {
    play: () => buttons().play(),
    pause: () => buttons().pause(),
    nexttrack: hasNext ? () => buttons().next?.() : undefined,
    previoustrack: hasPrevious ? () => buttons().previous?.() : undefined,
    seekbackward: ({ seekOffset }) => goTo(media, media.currentTime - (seekOffset ?? SECONDS_BACK)),
    seekforward: ({ seekOffset }) => goTo(media, media.currentTime + (seekOffset ?? SECONDS_ON)),
    seekto: ({ seekTime }) => {
      if (seekTime !== undefined) goTo(media, seekTime);
    },
  };
  for (const action of ACTIONS) setHandler(action, handlers[action] ?? null);
};

const showNothing = () => {
  shown = null;
  navigator.mediaSession.metadata = null;
  navigator.mediaSession.playbackState = 'none';
  navigator.mediaSession.setPositionState?.();
  for (const action of ACTIONS) setHandler(action, null);
};

/** The archive also sends a picture for finds that have none, so the app looks at it first. */
const addCover = (metadata: MediaMetadata, [address, ...others]: CoverAddress[]) => {
  if (!address) return;
  const cover = new Image();
  cover.onload = () => {
    // It may come late, for a find that nobody hears any more. Then this changes nothing.
    if (isArchiveTemple(cover)) return;
    const sizes = `${cover.naturalWidth}x${cover.naturalHeight}`;
    metadata.artwork = [{ src: cover.src, sizes }];
  };
  cover.onerror = () => addCover(metadata, others);
  if (address.crossOrigin) cover.crossOrigin = address.crossOrigin;
  cover.src = address.src;
};

const PLACE_EVENTS = ['pause', 'loadedmetadata', 'durationchange', 'seeked', 'ratechange'];

/** Shows it as soon as it plays, and keeps the place right. Returns what ends that. */
const follow = (media: HTMLMediaElement, showAll: () => void): (() => void) => {
  const show = () => {
    shown = media;
    showAll();
    showPlace(media);
  };
  const update = () => {
    if (shown === media) showPlace(media);
  };
  // This runs again when only a button has changed. That takes nothing from what started later.
  const isFree = !shown || shown.paused;
  if (shown === media || (isFree && !media.paused)) show();
  media.addEventListener('play', show);
  for (const name of PLACE_EVENTS) media.addEventListener(name, update);
  return () => {
    media.removeEventListener('play', show);
    for (const name of PLACE_EVENTS) media.removeEventListener(name, update);
  };
};

const isSupported = () => 'mediaSession' in navigator && 'MediaMetadata' in window;

/**
 * Title, cover and buttons for the lock screen, the keys of a keyboard and a headset. It is only
 * there after something was started.
 */
export const useMediaSession = (
  media: HTMLMediaElement | null,
  { identifier, title, creator, album }: NowPlaying,
  buttons: SessionButtons,
) => {
  const artist = [creator ?? []].flat().join(', ');
  const latest = useRef(buttons);
  latest.current = buttons;
  const hasNext = Boolean(buttons.next);
  const hasPrevious = Boolean(buttons.previous);

  useEffect(() => {
    if (!media || !isSupported()) return;
    return follow(media, () => {
      const metadata = new MediaMetadata({ title, artist, album });
      navigator.mediaSession.metadata = metadata;
      addCover(metadata, coverAddresses(identifier));
      showButtons(media, () => latest.current, { hasNext, hasPrevious });
    });
  }, [media, identifier, title, artist, album, hasNext, hasPrevious]);

  useEffect(
    () => () => {
      if (media && shown === media) showNothing();
    },
    [media],
  );
};
