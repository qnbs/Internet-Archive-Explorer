import type { MediaType } from './archive';

export interface CategoryContent {
  title: string;
  description: string;
  collectionUrl?: string;
  contributors?: { name: string; role: string }[];
}

export type Availability = 'all' | 'free' | 'borrowable';

/** `relevance` is the default. `oldest` goes by the date of the work, not of the upload. */
export type SearchSort = 'relevance' | 'popular' | 'newest' | 'oldest';

export interface Facets {
  mediaType: Set<MediaType>;
  yearStart?: number;
  yearEnd?: number;
  collection?: string;
  availability: Availability;
  language?: string;
  sort?: SearchSort;
}
