import { type FindKind, kindOf } from '@/components/shelf/finds';
import type { LibraryItem, LibraryShelf, SavedSearch, UserCollection } from '@/types';
import { toList } from '@/utils/itemFacts';
import { foldLanguage, hasItemLanguage, languageWords } from '@/utils/itemLanguages';

/** How many finds of each kind there are. A concert counts as audio, like everywhere in the app. */
export const countKinds = (items: LibraryItem[]): Map<FindKind, number> => {
  const counts = new Map<FindKind, number>();
  for (const item of items) counts.set(kindOf(item), (counts.get(kindOf(item)) ?? 0) + 1);
  return counts;
};

const ENTITIES: Record<string, string> = {
  '&nbsp;': ' ',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&amp;': '&',
};

/** What a formatted note says, for searching and for a preview. */
export const plainNote = (html: string): string =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(?:nbsp|lt|gt|quot|#39|amp);/g, (entity) => ENTITIES[entity])
    .replace(/\s+/g, ' ')
    .trim();

const isIn = (
  item: LibraryItem,
  filter: LibraryShelf,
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
    case 'notes':
      return plainNote(item.notes) !== '';
    case 'mediaType':
      return kindOf(item) === kindOf({ mediatype: filter.mediaType });
    default:
      return true;
  }
};

/** The finds behind an entry of the library menu, the latest first. */
export const filterLibrary = (
  items: LibraryItem[],
  filter: LibraryShelf,
  collections: readonly UserCollection[],
): LibraryItem[] => {
  const time = ({ notedAt, addedAt }: LibraryItem) =>
    filter.type === 'notes' ? (notedAt ?? addedAt) : addedAt;
  return items
    .filter((item) => isIn(item, filter, collections))
    .sort((first, second) => time(second) - time(first));
};

const searchTexts = new WeakMap<LibraryItem, string>();

/** Everything a find can be found by. Kept, because a large library is searched with every key. */
const searchTextOf = (item: LibraryItem): string => {
  const known = searchTexts.get(item);
  if (known !== undefined) return known;
  const { title, creator, tags, notes, language } = item;
  const parts = [title, ...toList(creator), ...tags, plainNote(notes), ...languageWords(language)];
  // The line break keeps the end of one part and the start of the next from making up a word.
  const text = parts.map(foldLanguage).join('\n');
  searchTexts.set(item, text);
  return text;
};

/** Looks for a text in title, author, tags and notes. */
export const searchLibrary = (items: LibraryItem[], text: string): LibraryItem[] => {
  const wanted = foldLanguage(text);
  if (!wanted) return items;
  return items.filter((item) => searchTextOf(item).includes(wanted));
};

export const filterByLanguage = (items: LibraryItem[], language?: string): LibraryItem[] =>
  language ? items.filter((item) => hasItemLanguage(item.language, language)) : items;

type Conditions = Omit<SavedSearch, 'id' | 'name'>;

const both = (first = '', second = ''): string | null => {
  if (foldLanguage(second).includes(foldLanguage(first))) return second;
  return foldLanguage(first).includes(foldLanguage(second)) ? first : null;
};

/**
 * One search for what a kept search leaves over and what is looked for in that. A search knows one
 * text and one language, so there is none for two different ones.
 */
export const refineSearch = (
  { shelf, ...kept }: Conditions,
  { text, language }: Omit<Conditions, 'shelf'>,
): Conditions | null => {
  const bothTexts = both(kept.text, text);
  const isOneLanguage = !kept.language || !language || kept.language === language;
  if (bothTexts === null || !isOneLanguage) return null;
  return { shelf, text: bothTexts, language: language ?? kept.language };
};

/** What a kept search finds today. */
export const runSavedSearch = (
  items: LibraryItem[],
  { shelf, text, language }: SavedSearch,
  collections: readonly UserCollection[],
): LibraryItem[] =>
  searchLibrary(filterByLanguage(filterLibrary(items, shelf, collections), language), text);
