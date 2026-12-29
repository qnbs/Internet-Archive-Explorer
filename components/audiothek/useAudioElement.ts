import { useAtomValue, useSetAtom } from 'jotai';
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { playerElementAtom, playerTimeAtom, playerVolumeAtom } from '@/store/audioPlayer';
import { logger } from '@/utils/logger';

interface UseAudioElementOptions {
  trackUrl: string | null;
  isPlaying: boolean;
  onEnded: () => void;
  onPlaybackStop: () => void;
}

interface ListenerHandlers {
  activeUrlRef: RefObject<string | null>;
  onTime: (seconds: number) => void;
  onDuration: (seconds: number) => void;
  onEnded: () => void;
  onError: () => void;
}

const isAbortError = (error: unknown): boolean => {
  if (error instanceof DOMException) return error.name === 'AbortError';
  return (
    typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError'
  );
};

const isActiveTrack = (audio: HTMLAudioElement, activeUrl: string | null): boolean =>
  Boolean(activeUrl) && audio.getAttribute('data-track-url') === activeUrl;

const readFiniteNonNegative = (value: number): number | null =>
  Number.isFinite(value) && value >= 0 ? value : null;

const attachAudioListeners = (
  audio: HTMLAudioElement,
  handlers: ListenerHandlers,
): (() => void) => {
  const { activeUrlRef, onTime, onDuration, onEnded, onError } = handlers;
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
  const handleError = () => {
    if (!isActiveTrack(audio, activeUrlRef.current)) return;
    logger.error('Audio playback error.');
    onError();
  };

  audio.addEventListener('timeupdate', handleTimeUpdate);
  audio.addEventListener('durationchange', handleDurationChange);
  audio.addEventListener('ended', handleEnded);
  audio.addEventListener('error', handleError);

  return () => {
    audio.removeEventListener('timeupdate', handleTimeUpdate);
    audio.removeEventListener('durationchange', handleDurationChange);
    audio.removeEventListener('ended', handleEnded);
    audio.removeEventListener('error', handleError);
  };
};

const shouldIgnorePlayError = (
  cancelled: boolean,
  activeUrl: string | null,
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
  trackUrl,
  isPlaying,
  onEnded,
  onPlaybackStop,
}: UseAudioElementOptions) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const activeUrlRef = useRef<string | null>(trackUrl);
  const setTime = useSetAtom(playerTimeAtom);
  const setElement = useSetAtom(playerElementAtom);
  const volume = useAtomValue(playerVolumeAtom);
  const [playbackError, setPlaybackError] = useState(false);

  activeUrlRef.current = trackUrl;

  const handleElementError = useCallback(() => {
    setPlaybackError(true);
    onPlaybackStop();
  }, [onPlaybackStop]);

  const resetTrackState = useCallback(() => {
    setTime({ currentTime: 0, duration: 0 });
    setPlaybackError(false);
  }, [setTime]);

  useEffect(() => {
    setElement(audioRef.current);
    return () => setElement(null);
  }, [setElement]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = Math.min(Math.max(volume, 0), 1);
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    return attachAudioListeners(audio, {
      activeUrlRef,
      onTime: (currentTime) => setTime((time) => ({ ...time, currentTime })),
      onDuration: (duration) => setTime((time) => ({ ...time, duration })),
      onEnded,
      onError: handleElementError,
    });
  }, [onEnded, handleElementError, setTime]);

  useEffect(() => {
    const audio = audioRef.current;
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
  }, [trackUrl, isPlaying, handleElementError, resetTrackState]);

  return { audioRef, playbackError };
};
