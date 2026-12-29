import { safeAtomWithStorage } from './safeStorage';

/** The interests somebody picked, by their keys. Nothing yet: the app chooses. */
export const pickedInterestsAtom = safeAtomWithStorage<string[] | null>('for-you-picks', null);
