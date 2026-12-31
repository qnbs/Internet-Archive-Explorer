import { useAtomValue, useSetAtom } from 'jotai';
import { useCallback, useEffect, useRef } from 'react';
import { isPlayingAtom, playerVolumeAtom, sleepAtom } from '@/store/audioPlayer';
import { sleepEndsAtAtom } from '@/store/sleepTimer';

const FADE_MS = 10_000;

/**
 * When somebody has started the player, or `null` while it is paused. From one part to the next it
 * never stops, so that does not count as a start.
 */
const useStartedAt = () => {
  const isPlaying = useAtomValue(isPlayingAtom);
  const startedAt = useRef<number | null>(null);
  useEffect(() => {
    startedAt.current = isPlaying ? Date.now() : null;
  }, [isPlaying]);
  return useCallback(() => startedAt.current, []);
};

/**
 * Lets the sound fade out and stop. It listens to the sound and has no clock of its own, because
 * browsers slow down the clocks of a page that nobody sees.
 */
export const useSleepTimer = (audio: HTMLAudioElement | null) => {
  const endsAt = useAtomValue(sleepEndsAtAtom);
  const setSleep = useSetAtom(sleepAtom);
  const volume = useAtomValue(playerVolumeAtom);
  const startedAt = useStartedAt();
  useEffect(() => {
    if (!audio || endsAt === null) return;
    const stop = () => {
      // First silence, and then the volume from before.
      audio.pause();
      setSleep(null);
    };
    const fade = () => {
      // Somebody moves the place in a pause. The timer may belong to a text that is read aloud.
      if (startedAt() === null) return;
      const left = endsAt - Date.now();
      if (left > 0) audio.volume = volume * Math.min(1, left / FADE_MS);
      else stop();
    };
    const checkAtStart = () => {
      if (endsAt > Date.now()) return;
      // Its time came while the next part was loading, or somebody has come back after it.
      if ((startedAt() ?? Date.now()) >= endsAt) setSleep(null);
      else stop();
    };
    audio.addEventListener('timeupdate', fade);
    audio.addEventListener('play', checkAtStart);
    return () => {
      audio.removeEventListener('timeupdate', fade);
      audio.removeEventListener('play', checkAtStart);
      audio.volume = volume;
    };
  }, [audio, endsAt, volume, setSleep, startedAt]);
};
