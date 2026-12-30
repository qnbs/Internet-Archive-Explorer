import type { Language } from '@/types';
import type { StoryFind } from '@/utils/storyFinds';
import { safeAtomWithStorage } from './safeStorage';

export interface Story {
  /** What it was written from. */
  draft: string;
  text: string;
  /** The language it was written in. Older stories do not know it. */
  language?: Language;
  /** The real finds that it may take up. */
  finds?: StoryFind[];
}

export const STORAGE_KEYS = {
  draft: 'storyteller-draft',
  story: 'storyteller-story',
  finds: 'storyteller-finds',
} as const;

export const storyDraftAtom = safeAtomWithStorage<string>(STORAGE_KEYS.draft, '');
export const storyFindsAtom = safeAtomWithStorage<StoryFind[]>(STORAGE_KEYS.finds, []);
/** The latest story. Earlier ones are in the AI archive if the user keeps one. */
export const storyAtom = safeAtomWithStorage<Story | null>(STORAGE_KEYS.story, null);
