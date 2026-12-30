import { useAtom, useAtomValue, useSetAtom, useStore } from 'jotai';
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { useMediaProgress } from '@/hooks/useMediaProgress';
import {
  isSkippedAtom,
  playerElementAtom,
  playerTimeAtom,
  playerVolumeAtom,
} from '@/store/audioPlayer';
import { progressAtom } from '@/store/progress';
import type { PlayableTrack } from '@/types';
import { logger } from '@/utils/logger';
import { timeToShow } from '@/utils/progress';

interface UseAudioElementOptions {
  track: PlayableTrack | null;
  isPlaying: boolean;
  onEnded: () => void;
  /** Also when a call or the headset stops it, or when it did not start. */
  onPlayingChange: (isPlaying: boolean) => void;
}

const NO_TRACK: Pick<PlayableTrack, 'playableUrl' | 'identifier' | 'fileName'> = {
  playableUrl: '',
  identifier: '',
};

interface ListenerHandlers {
  activeUrlRef: RefObject<string>;
  onTime: (seconds: number) => void;
  onDuration: (seconds: number) => void;
  onEnded: () => void;
  onPlayingChange: (isPlaying: boolean) => void;
  onError: () => void;
}

const isAbortError = (error: unknown): boolean => {
  if (error instanceof DOMException) return error.name === 'AbortError';
  return (
    typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError'
  );
};

const isActiveTrack = (audio: HTMLAudioElement, activeUrl: string): boolean =>
  Boolean(activeUrl) && audio.getAttribute('data-track-url') === activeUrl;

const readFiniteNonNegative = (value: number): number | null =>
  Number.isFinite(value) && value >= 0 ? value : null;

const attachAudioListeners = (
  audio: HTMLAudioElement,
  handlers: ListenerHandlers,
): (() => void) => {
  const { activeUrlRef, onTime, onDuration, onEnded, onPlayingChange, onError } = handlers;
  const handleTimeUpdate = () => {
    if (!isActiveTrack(audio, activeUrlRef.current)) return;
    const nextTime = readFiniteNonNegative(audio.currentTime);
    if (nextTime !== null) onTime(nextTime);
  };
  const handleDurationChange = () => {
    if (!isActiveTrack(audio, activeUrlRef.current)) return;
    onDuration(readFiniteNonNegative(audio.duration) ?? 0);
  };
  const handleEnded = () => {
    if (isActiveTrack(audio, activeUrlRef.current)) onEnded();
  };
  const handlePlay = () => {
    if (isActiveTrack(audio, activeUrlRef.current) && !audio.paused) onPlayingChange(true);
  };
  const handlePause = () => {
    // The end has its own message. This one can come late, when somebody has pressed play again.
    const hasStopped = audio.paused && !audio.ended;
    if (hasStopped && isActiveTrack(audio, activeUrlRef.current)) onPlayingChange(false);
  };
  const handleError = () => {
    if (!isActiveTrack(audio, activeUrlRef.current)) return;
    logger.error('Audio playback error.');
    onError();
  };

  audio.addEventListener('timeupdate', handleTimeUpdate);
  audio.addEventListener('durationchange', handleDurationChange);
  audio.addEventListener('ended', handleEnded);
  audio.addEventListener('play', handlePlay);
  audio.addEventListener('pause', handlePause);
  audio.addEventListener('error', handleError);

  return () => {
    audio.removeEventListener('timeupdate', handleTimeUpdate);
    audio.removeEventListener('durationchange', handleDurationChange);
    audio.removeEventListener('ended', handleEnded);
    audio.removeEventListener('play', handlePlay);
    audio.removeEventListener('pause', handlePause);
    audio.removeEventListener('error', handleError);
  };
};

const shouldIgnorePlayError = (
  cancelled: boolean,
  activeUrl: string,
  trackUrl: string,
  error: unknown,
): boolean => cancelled || activeUrl !== trackUrl || isAbortError(error);

const loadTrackIfChanged = (
  audio: HTMLAudioElement,
  trackUrl: string,
  onReset: () => void,
): void => {
  if (audio.getAttribute('data-track-url') === trackUrl) return;
  audio.setAttribute('data-track-url', trackUrl);
  audio.src = trackUrl;
  onReset();
  audio.load();
};

export const useAudioElement = ({
  track,
  isPlaying,
  onEnded,
  onPlayingChange,
}: UseAudioElementOptions) => {
  const { playableUrl: trackUrl, identifier, fileName: file = '' } = track ?? NO_TRACK;
  const store = useStore();
  const isSkipped = useAtomValue(isSkippedAtom);
  // The element comes later than the player if the first recording was only queued.
  const [audio, audioRef] = useAtom(playerElementAtom);
  const activeUrlRef = useRef(trackUrl);
  const setTime = useSetAtom(playerTimeAtom);
  const volume = useAtomValue(playerVolumeAtom);
  const [playbackError, setPlaybackError] = useState(false);

  activeUrlRef.current = trackUrl;

  const handleElementError = useCallback(() => {
    setPlaybackError(true);
    onPlayingChange(false);
  }, [onPlayingChange]);

  const resetTrackState = useCallback(() => {
    // Shows where it goes on, also before anybody starts it.
    setTime(timeToShow(store.get(progressAtom), { identifier, file }, store.get(isSkippedAtom)));
    setPlaybackError(false);
  }, [setTime, store, identifier, file]);

  useEffect(() => {
    if (audio) audio.volume = Math.min(Math.max(volume, 0), 1);
  }, [audio, volume]);

  useEffect(() => {
    if (!audio) return;
    return attachAudioListeners(audio, {
      activeUrlRef,
      onTime: (currentTime) => setTime((time) => ({ ...time, currentTime })),
      onDuration: (duration) => setTime((time) => ({ ...time, duration })),
      onEnded,
      onPlayingChange,
      onError: handleElementError,
    });
  }, [audio, onEnded, onPlayingChange, handleElementError, setTime]);

  useEffect(() => {
    if (!audio || !trackUrl) return;

    let cancelled = false;
    loadTrackIfChanged(audio, trackUrl, resetTrackState);

    if (!isPlaying) {
      audio.pause();
      return;
    }

    setPlaybackError(false);
    audio.play().catch((error: unknown) => {
      if (shouldIgnorePlayError(cancelled, activeUrlRef.current, trackUrl, error)) return;
      logger.error('Audio play failed:', error);
      handleElementError();
    });

    return () => {
      cancelled = true;
    };
  }, [audio, trackUrl, isPlaying, handleElementError, resetTrackState]);

  // After the effect that gives the element its address.
  useMediaProgress(audio, identifier, file, isSkipped);

  return { audioRef, playbackError };
};
