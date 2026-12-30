import { atom } from 'jotai';
import { SPEEDS, type Speed } from './playerSpeed';
import { safeAtomWithStorage } from './safeStorage';

const storedSpeedAtom = safeAtomWithStorage<number>('read-aloud-speed', 1);
export const readingSpeedAtom = atom(
  (get): Speed => SPEEDS.find((own) => own === get(storedSpeedAtom)) ?? 1,
  (_get, set, speed: Speed) => set(storedSpeedAtom, speed),
);

/** The voice that somebody has chosen, for each language, such as `{ de: 'urn:…' }`. */
export const chosenVoicesAtom = safeAtomWithStorage<Record<string, string>>(
  'read-aloud-voices',
  {},
);
