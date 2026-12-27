import { type FindKind, kindOf } from '@/components/shelf/finds';
import type { LibraryFilter, LibraryItem, UserCollection } from '@/types';
import { toList } from '@/utils/itemFacts';
import { foldLanguage, languageWords } from '@/utils/itemLanguages';

/** How many finds of each kind there are. A concert counts as audio, like everywhere in the app. */
export const countKinds = (items: LibraryItem[]): Map<FindKind, number> => {
  const counts = new Map<FindKind, number>();
  for (const item of items) counts.set(kindOf(item), (counts.get(kindOf(item)) ?? 0) + 1);
  return counts;
};

const isIn = (
  item: LibraryItem,
  filter: LibraryFilter,
  collections: readonly UserCollection[],
): boolean => {
  switch (filter.type) {
    case 'collection':
      return !!collections
        .find(({ id }) => id === filter.id)
        ?.itemIdentifiers.includes(item.identifier);
    case 'tag':
      return item.tags.includes(filter.tag);
    case 'untagged':
      return item.tags.length === 0;
    case 'mediaType':
      return kindOf(item) === kindOf({ mediatype: filter.mediaType });
    default:
      return true;
  }
};

/** The finds behind an entry of the library menu, the latest first. */
export const filterLibrary = (
  items: LibraryItem[],
  filter: LibraryFilter,
  collections: readonly UserCollection[],
): LibraryItem[] =>
  items
    .filter((item) => isIn(item, filter, collections))
    .sort((first, second) => second.addedAt - first.addedAt);

/** Looks for a text in title, author, tags and notes. */
export const searchLibrary = (items: LibraryItem[], text: string): LibraryItem[] => {
  const wanted = foldLanguage(text);
  if (!wanted) return items;
  return items.filter(({ title, creator, tags, notes, language }) =>
    [title, ...toList(creator), ...tags, notes, ...languageWords(language)].some((part) =>
      foldLanguage(part).includes(wanted),
    ),
  );
};
