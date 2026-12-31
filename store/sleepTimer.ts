import { atom } from 'jotai';
import { type Sleep, sleepAtom } from './audioPlayer';

export const SLEEP_MINUTES = [15, 30, 45, 60] as const;

export const sleepAfter = (minutes: number): Sleep => ({
  minutes,
  endsAt: Date.now() + minutes * 60_000,
});

/**
 * Whether what began at `startedAt` has to end now. The timer is off then, also if somebody has only
 * come back after its time: that begins anew.
 */
export const endSleepAtom = atom(null, (get, set, startedAt: number): boolean => {
  const sleep = get(sleepAtom);
  if (sleep === null || sleep === 'endOfPart' || sleep.endsAt > Date.now()) return false;
  set(sleepAtom, null);
  return startedAt < sleep.endsAt;
});
