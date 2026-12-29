import { safeAtomWithStorage } from './safeStorage';

export interface Story {
  /** What it was written from. */
  draft: string;
  text: string;
}

export const STORAGE_KEYS = {
  draft: 'storyteller-draft',
  story: 'storyteller-story',
} as const;

export const storyDraftAtom = safeAtomWithStorage<string>(STORAGE_KEYS.draft, '');
/** The latest story. Earlier ones are in the AI archive if the user keeps one. */
export const storyAtom = safeAtomWithStorage<Story | null>(STORAGE_KEYS.story, null);
