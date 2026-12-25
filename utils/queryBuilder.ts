import type { Facets } from '@/types';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';

interface QueryOptions {
  base?: string;
  text?: string;
  facets?: Partial<Facets>;
}

/** Live concerts are audio with a type of their own. */
const SEARCH_TYPES: ReadonlyMap<string, string> = new Map([['audio', 'audio OR etree']]);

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
      const mediaTypes = Array.from(
        facets.mediaType,
        (type) => SEARCH_TYPES.get(type) ?? type,
      ).join(' OR ');
      queryParts.push(`mediatype:(${mediaTypes})`);
    }

    if (facets.yearStart && facets.yearEnd) {
      queryParts.push(`publicdate:[${facets.yearStart} TO ${facets.yearEnd}]`);
    } else if (facets.yearStart) {
      queryParts.push(`publicdate:[${facets.yearStart} TO 9999]`);
    } else if (facets.yearEnd) {
      queryParts.push(`publicdate:[0000 TO ${facets.yearEnd}]`);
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
