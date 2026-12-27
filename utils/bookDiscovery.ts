import type { BookDiscoveryFilters } from '@/types';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';
import { LENDING_COLLECTION } from '@/utils/bookLending';
import { languageClause } from '@/utils/itemLanguages';
import { buildArchiveSort } from '@/utils/queryBuilder';
import { BOOK_SHELVES } from '@/utils/shelves';

export const DEFAULT_BOOK_FILTERS: BookDiscoveryFilters = {
  query: '',
  language: undefined,
  yearStart: undefined,
  yearEnd: undefined,
  sort: 'popular',
  lendingOnly: false,
};

const BOOK_COLLECTION_CLAUSE = (() => {
  const unique = Array.from(
    new Set(BOOK_SHELVES.map((shelf) => shelf.collection).filter((c): c is string => Boolean(c))),
  );
  return `collection:(${unique.join(' OR ')})`;
})();

export const parseBookYear = (raw: string): number | undefined => {
  const trimmed = raw.trim();
  if (!/^[1-9]\d{3}$/.test(trimmed)) return undefined;
  const parsed = Number(trimmed);
  return Number.isInteger(parsed) ? parsed : undefined;
};

export const hasActiveBookFilters = (filters: BookDiscoveryFilters): boolean =>
  filters.query.trim().length > 0 ||
  Boolean(filters.language) ||
  filters.yearStart !== undefined ||
  filters.yearEnd !== undefined ||
  filters.sort !== DEFAULT_BOOK_FILTERS.sort ||
  Boolean(filters.lendingOnly);

const formatYearRange = (yearStart?: number, yearEnd?: number): string | null => {
  const hasStart = yearStart !== undefined;
  const hasEnd = yearEnd !== undefined;
  if (!hasStart && !hasEnd) return null;
  if (hasStart && hasEnd) {
    const first = Math.min(yearStart, yearEnd);
    const last = Math.max(yearStart, yearEnd);
    return `year:[${first} TO ${last}]`;
  }
  return `year:[${yearStart ?? '*'} TO ${yearEnd ?? '*'}]`;
};

const buildTextTermClause = (rawQuery: string): string | null => {
  const trimmed = rawQuery.trim();
  if (!trimmed) return null;
  const escaped = escapeArchiveQueryLiteral(trimmed);
  return `(title:("${escaped}") OR creator:("${escaped}") OR "${escaped}")`;
};

/**
 * Builds an Archive.org Lucene query scoped to books/texts.
 * Anchors browsing-only filters to verified book collections so `mediatype:texts` alone
 * does not drown book shelves in unrelated documents.
 */
export const buildBooksDiscoveryQuery = (filters: BookDiscoveryFilters): string => {
  const parts: string[] = ['mediatype:texts'];
  const termClause = buildTextTermClause(filters.query);

  if (filters.lendingOnly) {
    parts.push(`collection:${LENDING_COLLECTION}`);
    if (termClause) parts.push(termClause);
  } else if (termClause) {
    parts.push(termClause);
  } else {
    parts.push(BOOK_COLLECTION_CLAUSE);
  }

  const clause = languageClause(filters.language);
  if (clause) {
    parts.push(clause);
  }

  const years = formatYearRange(filters.yearStart, filters.yearEnd);
  if (years) {
    parts.push(years);
  }

  return parts.join(' AND ');
};

export const buildBooksDiscoverySort = (filters: BookDiscoveryFilters): string[] =>
  buildArchiveSort(filters.sort, filters.query);
