import { useCallback, useEffect, useRef, useState } from 'react';
import { logger } from '@/utils/logger';

interface UseAudioElementOptions {
  trackUrl: string | null;
  isPlaying: boolean;
  onEnded: () => void;
  onPlaybackStop: () => void;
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

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      if (!isActiveTrack(audio, activeUrlRef.current)) return;
      const nextTime = readFiniteNonNegative(audio.currentTime);
      if (nextTime !== null) setCurrentTime(nextTime);
    };
    const handleDurationChange = () => {
      if (!isActiveTrack(audio, activeUrlRef.current)) return;
      setDuration(readFiniteNonNegative(audio.duration) ?? 0);
    };
    const handleEnded = () => {
      if (isActiveTrack(audio, activeUrlRef.current)) onEnded();
    };
    const handleError = () => {
      if (!isActiveTrack(audio, activeUrlRef.current)) return;
      logger.error('Audio playback error.');
      setPlaybackError(true);
      onPlaybackStop();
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
  }, [onEnded, onPlaybackStop]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !trackUrl) return;

    let cancelled = false;
    if (audio.getAttribute('data-track-url') !== trackUrl) {
      audio.setAttribute('data-track-url', trackUrl);
      audio.src = trackUrl;
      setCurrentTime(0);
      setDuration(0);
      setPlaybackError(false);
      audio.load();
    }

    if (!isPlaying) {
      audio.pause();
      return;
    }

    setPlaybackError(false);
    audio.play().catch((error: unknown) => {
      const stale = cancelled || activeUrlRef.current !== trackUrl;
      if (stale || isAbortError(error)) return;
      logger.error('Audio play failed:', error);
      setPlaybackError(true);
      onPlaybackStop();
    });

    return () => {
      cancelled = true;
    };
  }, [trackUrl, isPlaying, onPlaybackStop]);

  const seekTo = useCallback((seconds: number) => {
    if (!audioRef.current || !Number.isFinite(seconds)) return;
    audioRef.current.currentTime = seconds;
    setCurrentTime(seconds);
  }, []);

  return { audioRef, currentTime, duration, playbackError, seekTo };
};
