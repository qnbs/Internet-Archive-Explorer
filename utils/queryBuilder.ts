import type { Facets, SearchSort } from '@/types';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';

interface QueryOptions {
  base?: string;
  text?: string;
  facets?: Partial<Facets>;
}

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
      const mediaTypes = Array.from(facets.mediaType).join(' OR ');
      queryParts.push(`mediatype:(${mediaTypes})`);
    }

    // The year of the work. `publicdate` would be the day of the upload.
    const { yearStart, yearEnd } = facets;
    if (yearStart && yearEnd) {
      // The order in which the two years were typed does not matter.
      const [first, last] = [yearStart, yearEnd].sort((a, b) => a - b);
      queryParts.push(`year:[${first} TO ${last}]`);
    } else if (yearStart || yearEnd) {
      queryParts.push(`year:[${yearStart || '*'} TO ${yearEnd || '*'}]`);
    }

    if (facets.collection) {
      queryParts.push(`collection:("${escapeArchiveQueryLiteral(facets.collection)}")`);
    }

    if (facets.availability === 'borrowable') {
      queryParts.push(`access-restricted-item:"true"`);
    } else if (facets.availability === 'free') {
      queryParts.push(`NOT access-restricted-item:"true"`);
    }

    if (facets.language) {
      queryParts.push(`language:("${escapeArchiveQueryLiteral(facets.language)}")`);
    }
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
