import type { MediaObjectName } from '@/components/icons/MediaObject';
import type { ArchiveItemSummary, ArchiveMetadata } from '@/types';
import { toList, yearOfWork } from '@/utils/itemFacts';

export type FindKind = 'film' | 'audio' | 'book' | 'image' | 'game' | 'web' | 'collection';

const KINDS = new Map<string, FindKind>([
  ['movies', 'film'],
  ['audio', 'audio'],
  ['etree', 'audio'],
  ['texts', 'book'],
  ['image', 'image'],
  ['software', 'game'],
  ['web', 'web'],
]);

export const kindOf = (item: Pick<ArchiveItemSummary, 'mediatype'>): FindKind =>
  KINDS.get(item.mediatype) ?? 'collection';

/** The drawn object for each kind. A collection is a crate, for which a row of spines stands. */
export const OBJECT_OF_KIND: Readonly<Record<FindKind, MediaObjectName>> = {
  film: 'film',
  audio: 'audio',
  book: 'books',
  image: 'image',
  game: 'game',
  web: 'web',
  collection: 'books',
};

/** "Georges Méliès, 1902". The year in which an item was uploaded would mislead here. */
export const creditOf = ({ creator, year }: ArchiveItemSummary): string => {
  const names = Array.isArray(creator) ? creator.join(', ') : creator;
  return [names, year].filter(Boolean).join(', ');
};

/** Who made it and when. The full record of the archive knows more than a search result. */
export const creditLine = (item: ArchiveItemSummary, record: ArchiveMetadata | null): string =>
  record
    ? [...toList(record.metadata.creator), yearOfWork(record.metadata)].filter(Boolean).join(', ')
    : creditOf(item);
