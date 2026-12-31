import { useAtom, useAtomValue } from 'jotai';
import { useEffect } from 'react';
import { isPlayingAtom, isReadingAtom, sleepAtom } from '@/store/audioPlayer';
import { sleepEndsAtAtom } from '@/store/sleepTimer';

/**
 * The sleep timer, for whatever shows or sets it. While something is heard, that ends with the timer.
 * In a pause nothing would, so the timer is switched off here once its time has passed.
 */
export const useSleep = () => {
  const [sleep, setSleep] = useAtom(sleepAtom);
  const isPlaying = useAtomValue(isPlayingAtom);
  const isReading = useAtomValue(isReadingAtom);
  const isHeard = isPlaying || isReading;
  const endsAt = useAtomValue(sleepEndsAtAtom);
  useEffect(() => {
    if (isHeard || endsAt === null) return;
    const timeout = setTimeout(() => setSleep(null), Math.max(0, endsAt - Date.now()));
    return () => clearTimeout(timeout);
  }, [isHeard, endsAt, setSleep]);
  return [sleep, setSleep] as const;
};
