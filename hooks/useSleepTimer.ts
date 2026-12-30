import { useAtom, useAtomValue } from 'jotai';
import { useCallback, useEffect, useRef } from 'react';
import { isPlayingAtom, playerVolumeAtom, sleepAtom } from '@/store/audioPlayer';

const FADE_MS = 10_000;

/**
 * Tells once whether the player has stopped since the last start. From one part to the next it never
 * does, only a person stops it.
 */
const useWasStopped = () => {
  const isPlaying = useAtomValue(isPlayingAtom);
  const wasStopped = useRef(false);
  useEffect(() => {
    if (!isPlaying) wasStopped.current = true;
  }, [isPlaying]);
  return useCallback(() => {
    const answer = wasStopped.current;
    wasStopped.current = false;
    return answer;
  }, []);
};

/**
 * Lets the sound fade out and stop. It listens to the sound and has no clock of its own, because
 * browsers slow down the clocks of a page that nobody sees.
 */
export const useSleepTimer = (audio: HTMLAudioElement | null) => {
  const [sleep, setSleep] = useAtom(sleepAtom);
  const volume = useAtomValue(playerVolumeAtom);
  const endsAt = sleep === null || sleep === 'endOfPart' ? null : sleep.endsAt;

  const wasStopped = useWasStopped();
  useEffect(() => {
    if (!audio || endsAt === null) return;
    const stop = () => {
      // First silence, and then the volume from before.
      audio.pause();
      setSleep(null);
    };
    const fade = () => {
      const left = endsAt - Date.now();
      if (left > 0) audio.volume = volume * Math.min(1, left / FADE_MS);
      else stop();
    };
    const checkAtStart = () => {
      const isWanted = wasStopped();
      if (endsAt > Date.now()) return;
      // Its time came while the next part was loading, or somebody has come back after it.
      if (isWanted) setSleep(null);
      else stop();
    };
    audio.addEventListener('timeupdate', fade);
    audio.addEventListener('play', checkAtStart);
    return () => {
      audio.removeEventListener('timeupdate', fade);
      audio.removeEventListener('play', checkAtStart);
      audio.volume = volume;
    };
  }, [audio, endsAt, volume, setSleep, wasStopped]);
};
