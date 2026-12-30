import { useAtom, useAtomValue } from 'jotai';
import { useEffect } from 'react';
import { playerVolumeAtom, sleepAtom } from '@/store/audioPlayer';

const FADE_MS = 10_000;

/**
 * Lets the sound fade out and stop. It listens to the sound and has no clock of its own, because
 * browsers slow down the clocks of a page that nobody sees.
 */
export const useSleepTimer = (audio: HTMLAudioElement | null) => {
  const [sleep, setSleep] = useAtom(sleepAtom);
  const volume = useAtomValue(playerVolumeAtom);
  const endsAt = sleep === null || sleep === 'endOfPart' ? null : sleep.endsAt;

  useEffect(() => {
    if (!audio || endsAt === null) return;
    const fade = () => {
      const left = endsAt - Date.now();
      if (left > 0) {
        audio.volume = volume * Math.min(1, left / FADE_MS);
        return;
      }
      // First silence, and then the volume from before.
      audio.pause();
      setSleep(null);
    };
    const forgetIfOver = () => {
      // It was paused by hand in the meantime.
      if (endsAt <= Date.now()) setSleep(null);
    };
    audio.addEventListener('timeupdate', fade);
    audio.addEventListener('play', forgetIfOver);
    return () => {
      audio.removeEventListener('timeupdate', fade);
      audio.removeEventListener('play', forgetIfOver);
      audio.volume = volume;
    };
  }, [audio, endsAt, volume, setSleep]);
};
