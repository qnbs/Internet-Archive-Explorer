import { useAtomValue } from 'jotai';
import { useEffect } from 'react';
import { speedAtom } from '@/store/playerSpeed';

/** Lets the recording run faster or slower, with voices as high as before. */
export const useSpeed = (audio: HTMLAudioElement | null) => {
  const speed = useAtomValue(speedAtom);
  useEffect(() => {
    if (!audio) return;
    audio.preservesPitch = true;
    // The next file starts with this one.
    audio.defaultPlaybackRate = speed;
    audio.playbackRate = speed;
  }, [audio, speed]);
};
