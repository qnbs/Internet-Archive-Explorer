import type { Facets, SearchSort } from '@/types';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';
import { languageClause } from '@/utils/itemLanguages';

/** Everything there is to see, hear, read and play. No collections, crawl data or accounts. */
export const ALL_FINDS = 'mediatype:(texts OR movies OR audio OR etree OR image OR software)';

interface QueryOptions {
  base?: string;
  text?: string;
  facets?: Partial<Facets>;
}

/** The year of the work, not of the upload. The order in which the years were typed is free. */
const yearRange = ({ yearStart, yearEnd }: Partial<Facets>): string | null => {
  if (!yearStart && !yearEnd) return null;
  const isReversed = !!yearStart && !!yearEnd && yearStart > yearEnd;
  const [first, last] = isReversed ? [yearEnd, yearStart] : [yearStart, yearEnd];
  return `year:[${first || '*'} TO ${last || '*'}]`;
};

/** Live concerts are audio with a type of their own. */
const SEARCH_TYPES: ReadonlyMap<string, string> = new Map([['audio', 'audio OR etree']]);

export const mediaTypeClause = (types: Iterable<string>): string =>
  `mediatype:(${Array.from(types, (type) => SEARCH_TYPES.get(type) ?? type).join(' OR ')})`;

/**
 * Builds a valid Lucene query string for the Internet Archive API.
 * @param options An object containing the query parts.
 * @returns A formatted query string.
 */
export const buildArchiveQuery = (options: QueryOptions = {}): string => {
  const { base, text, facets } = options;
  const queryParts: string[] = [];

  if (base) {
    queryParts.push(base);
  }

  if (text?.trim()) {
    queryParts.push(`(${text.trim()})`);
  }

  if (facets) {
    if (facets.mediaType?.size) {
      queryParts.push(mediaTypeClause(facets.mediaType));
    }

    const years = yearRange(facets);
    if (years) queryParts.push(years);

    if (facets.collection) {
      queryParts.push(`collection:("${escapeArchiveQueryLiteral(facets.collection)}")`);
    }

    if (facets.availability === 'borrowable') {
      queryParts.push(`access-restricted-item:"true"`);
    } else if (facets.availability === 'free') {
      queryParts.push(`NOT access-restricted-item:"true"`);
    }

    const clause = languageClause(facets.language);
    if (clause) queryParts.push(clause);
  }

  return queryParts.join(' AND ');
};

const SORT_FIELDS: Readonly<Record<Exclude<SearchSort, 'relevance'>, string>> = {
  popular: '-downloads',
  newest: '-publicdate',
  oldest: 'date',
};

/** The order for the API. Without search words nothing can match best, so popular finds lead. */
export const buildArchiveSort = (sort: SearchSort = 'relevance', text = ''): string[] => {
  if (sort !== 'relevance') return [SORT_FIELDS[sort]];
  return text.trim() ? [] : [SORT_FIELDS.popular];
};
