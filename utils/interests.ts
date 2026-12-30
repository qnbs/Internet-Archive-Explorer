import type { LibraryItem, MediaType } from '@/types';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';
import { toList } from '@/utils/itemFacts';
import { mediaTypeClause } from '@/utils/queryBuilder';

export type InterestKind = 'creator' | 'topic' | 'tag' | 'search';

/** Something the library or the last search says about a person, and what to suggest for it. */
export interface Interest {
  key: string;
  kind: InterestKind;
  term: string;
  /** How many saved finds speak for it, and one of them as an example. */
  count: number;
  example?: string;
  /** What kinds of finds these are, so that a tag for films suggests films. */
  mediatypes?: MediaType[];
}

/** An own tag says more than a name, and a name more than one of many key words. */
const WEIGHTS: Readonly<Record<InterestKind, number>> = { tag: 3, creator: 2, topic: 1, search: 0 };
const MOST_TERMS = 12;
const MOST_CHOSEN = 5;
const MOST_CHOSEN_OF_A_KIND = 2;

/** These stand in countless records and say nothing about what somebody likes. */
const EMPTY_WORDS = new Set([
  'unknown',
  'unknown artist',
  'unknown author',
  'various',
  'various artists',
  'anonymous',
  'n/a',
  'none',
  'other',
  'internet archive',
  'movie',
  'movies',
  'film',
  'films',
  'video',
  'videos',
  'audio',
  'music',
  'book',
  'books',
  'text',
  'texts',
  'image',
  'images',
  'software',
  'game',
  'games',
  'public domain',
]);

const toKey = (kind: InterestKind, term: string) => `${kind}:${term.trim().toLowerCase()}`;

export const isTopicKey = (key: string): boolean => key.startsWith(toKey('topic', ''));

/** Whether a name or key word says anything about a find. */
export const isTelling = (term: string) =>
  term.length > 1 && term.length <= 60 && !EMPTY_WORDS.has(term.toLowerCase());

interface Counted extends Interest {
  /** When the newest find that speaks for it was saved. */
  latest: number;
}

const byWeight = (a: Counted, b: Counted) =>
  b.count * WEIGHTS[b.kind] - a.count * WEIGHTS[a.kind] || b.latest - a.latest;

const countTerms = (
  kind: InterestKind,
  items: readonly LibraryItem[],
  termsOf: (item: LibraryItem) => string[],
): Counted[] => {
  const found = new Map<string, Counted>();
  for (const item of items) {
    const seen = new Set<string>();
    for (const term of termsOf(item).map((text) => text.trim())) {
      const key = toKey(kind, term);
      // One find speaks once for "Silent film", even if it also says "silent film".
      if (seen.has(key) || !isTelling(term)) continue;
      seen.add(key);
      const known = found.get(key);
      if (!known) {
        found.set(key, {
          key,
          kind,
          term,
          count: 1,
          example: item.title,
          mediatypes: [item.mediatype],
          latest: item.addedAt,
        });
      } else {
        known.count += 1;
        known.latest = Math.max(known.latest, item.addedAt);
        known.mediatypes = [...new Set([...(known.mediatypes ?? []), item.mediatype])];
      }
    }
  }
  return [...found.values()];
};

/** Some records hold all their key words in one text. */
export const splitTopics = (topics: string[]) => topics.flatMap((topic) => topic.split(';'));

/** What to suggest finds for, the most telling first. Everything is worked out on the device. */
export const findInterests = (
  items: readonly LibraryItem[],
  topics: ReadonlyMap<string, string[]>,
  lastSearch?: string,
): Interest[] => {
  const creators = countTerms('creator', items, ({ creator }) => toList(creator));
  const names = new Set(creators.map(({ term }) => term.toLowerCase()));
  const terms = [
    ...countTerms('tag', items, ({ tags }) => tags),
    ...creators,
    // One find has many key words. Only what several share is an interest.
    ...countTerms('topic', items, ({ identifier }) =>
      splitTopics(topics.get(identifier) ?? []),
    ).filter(({ term, count }) => count > 1 && !names.has(term.toLowerCase())),
  ].sort(byWeight);
  const search = lastSearch?.trim() ?? '';
  const isKnown = terms.some(({ term }) => toWords(term) === toWords(search));
  return [
    ...(toWords(search) && !isKnown && !isExpertSearch(search)
      ? [{ key: toKey('search', search), kind: 'search' as const, term: search, count: 0 }]
      : []),
    ...terms.slice(0, MOST_TERMS),
  ];
};

/** A first choice that does not only follow one kind of clue. */
export const chooseInterests = (interests: readonly Interest[]): string[] => {
  const chosen: Interest[] = [];
  for (const interest of interests) {
    const alike = chosen.filter(({ kind }) => kind === interest.kind).length;
    if (alike < MOST_CHOSEN_OF_A_KIND && chosen.length < MOST_CHOSEN) chosen.push(interest);
  }
  return chosen.map(({ key }) => key);
};

/** Sources to look for, but nothing to suggest to somebody who likes silent films. */
export const NO_PROPAGANDA = 'NOT (title:NSDAP OR subject:(NSDAP OR "nazi propaganda"))';

/** The words of a search in any order, without signs that mean something to the archive. */
const toWords = (term: string) =>
  term
    .match(/[\p{L}\p{N}]+/gu)
    ?.join(' ')
    .toLowerCase() ?? '';

/** A search for a certain creator or collection, which the app or an expert put together. */
const isExpertSearch = (search: string) => /\w:\S/.test(search);

/** Nothing in it that the archive would take for a command, such as in "Favorites :)". */
const isPlain = (term: string) =>
  /^[\p{L}\p{N}]+(?:[ '-][\p{L}\p{N}]+)*$/u.test(term) && !/\b(?:AND|OR|NOT|TO)\b/.test(term);

export const asPhrase = (term: string) => `"${escapeArchiveQueryLiteral(term)}"`;

/** What the search page looks for if somebody wants to see all of it. */
export const searchFor = ({ kind, term }: Interest): string => {
  if (kind === 'creator') return `creator:(${asPhrase(term)})`;
  return kind === 'search' || isPlain(term) ? term : asPhrase(term);
};

/** The kinds of finds a shelf shows, if it is not open to all. */
export const mediaTypesOf = ({ kind, mediatypes = [] }: Interest): Set<MediaType> => {
  const isTheme = kind === 'topic' || kind === 'tag';
  return new Set(isTheme ? mediatypes : []);
};

/** Finds the suggestions for an interest in the archive. */
export const queryOf = (interest: Interest): string => {
  const { kind, term } = interest;
  const phrase = asPhrase(term);
  const parts: Readonly<Record<InterestKind, string>> = {
    creator: `creator:(${phrase})`,
    topic: `subject:(${phrase})`,
    tag: `(subject:(${phrase}) OR title:(${phrase}))`,
    search: `(subject:(${toWords(term)}) OR title:(${toWords(term)}))`,
  };
  const mediaTypes = mediaTypesOf(interest);
  return [
    parts[kind],
    mediaTypes.size > 0 ? `AND ${mediaTypeClause(mediaTypes)}` : 'AND NOT mediatype:collection',
    ...(kind !== 'creator' && !/nsdap|nazi|propaganda/i.test(term) ? [`AND ${NO_PROPAGANDA}`] : []),
  ].join(' ');
};
