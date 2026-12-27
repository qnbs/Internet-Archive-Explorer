import type { FindKind } from '@/components/shelf/finds';
import { type Availability, MediaType, type SearchSort } from '@/types';

export const KIND_OPTIONS: readonly { type: MediaType; kind: FindKind }[] = [
  { type: MediaType.Movies, kind: 'film' },
  { type: MediaType.Audio, kind: 'audio' },
  { type: MediaType.Texts, kind: 'book' },
  { type: MediaType.Image, kind: 'image' },
  { type: MediaType.Software, kind: 'game' },
];

export const AVAILABILITY_OPTIONS: readonly Availability[] = ['all', 'free', 'borrowable'];

export const SORT_OPTIONS: readonly SearchSort[] = ['relevance', 'popular', 'newest', 'oldest'];

export { languageOptions, nameOfLanguage } from '@/utils/itemLanguages';
