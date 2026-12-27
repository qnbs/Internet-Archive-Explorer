import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';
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

const seekAudioElement = (
  audio: HTMLAudioElement | null,
  seconds: number,
  onTime: (next: number) => void,
): void => {
  if (!audio || !Number.isFinite(seconds)) return;
  audio.currentTime = seconds;
  onTime(seconds);
};

export const useAudioElement = ({
  trackUrl,
  isPlaying,
  onEnded,
  onPlaybackStop,
}: UseAudioElementOptions) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const activeUrlRef = useRef<string | null>(trackUrl);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackError, setPlaybackError] = useState(false);

  activeUrlRef.current = trackUrl;

  const handleElementError = useCallback(() => {
    setPlaybackError(true);
    onPlaybackStop();
  }, [onPlaybackStop]);

  const resetTrackState = useCallback(() => {
    setCurrentTime(0);
    setDuration(0);
    setPlaybackError(false);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    return attachAudioListeners(audio, {
      activeUrlRef,
      onTime: setCurrentTime,
      onDuration: setDuration,
      onEnded,
      onError: handleElementError,
    });
  }, [onEnded, handleElementError]);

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

  const seekTo = useCallback((seconds: number) => {
    seekAudioElement(audioRef.current, seconds, setCurrentTime);
  }, []);

  return { audioRef, currentTime, duration, playbackError, seekTo };
};
