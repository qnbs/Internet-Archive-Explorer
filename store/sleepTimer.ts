import { atom } from 'jotai';
import { type Sleep, sleepAtom } from './audioPlayer';

export const SLEEP_MINUTES = [15, 30, 45, 60] as const;

export const sleepAfter = (minutes: number): Sleep => ({
  minutes,
  endsAt: Date.now() + minutes * 60_000,
});

/** When the sound has to end, if that goes by the clock. */
export const sleepEndsAtAtom = atom((get): number | null => {
  const sleep = get(sleepAtom);
  return sleep === null || sleep === 'endOfPart' ? null : sleep.endsAt;
});

/**
 * Whether what began at `startedAt` has to end now. The timer is off then, also if somebody has only
 * come back after its time: that begins anew.
 */
export const endSleepAtom = atom(null, (get, set, startedAt: number): boolean => {
  const endsAt = get(sleepEndsAtAtom);
  if (endsAt === null || endsAt > Date.now()) return false;
  set(sleepAtom, null);
  return startedAt < endsAt;
});
