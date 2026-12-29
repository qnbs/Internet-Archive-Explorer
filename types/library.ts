import type { ArchiveItemSummary, MediaType } from './archive';

export interface LibraryItem extends ArchiveItemSummary {
  notes: string;
  tags: string[];
  addedAt: number;
  /** When the notes were last changed. Older entries do not have it. */
  notedAt?: number;
  /** The best result in a game, in the player's own words. */
  bestResult?: string;
  collections: string[];
}

export const MAX_RESULT_LENGTH = 80;

/** A part of the library that finds can be in. */
export type LibraryShelf =
  | { type: 'all' }
  | { type: 'notes' }
  | { type: 'untagged' }
  | { type: 'collection'; id: string }
  | { type: 'tag'; tag: string }
  | { type: 'mediaType'; mediaType: MediaType };

/** What can be open in the library. */
export type LibraryFilter =
  | LibraryShelf
  | { type: 'dashboard' }
  | { type: 'tags' }
  | { type: 'saved'; id: string };

/** A search in the library that is kept under a name. */
/** A longer name or search is cut, so that it fits into a backup. */
export const MAX_NAME_LENGTH = 512;
export const MAX_TAG_LENGTH = 128;

export interface SavedSearch {
  id: string;
  name: string;
  shelf: LibraryShelf;
  text: string;
  language?: string;
}

export interface UserCollection {
  id: string;
  name: string;
  itemIdentifiers: string[];
}
