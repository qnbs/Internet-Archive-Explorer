import { describe, expect, it } from 'vitest';
import {
  buildBooksDiscoveryQuery,
  buildBooksDiscoverySort,
  DEFAULT_BOOK_FILTERS,
  hasActiveBookFilters,
  parseBookYear,
} from '@/utils/bookDiscovery';

describe('bookDiscovery (#128)', () => {
  it('detects active filters and parses only valid 4-digit publication years', () => {
    expect(hasActiveBookFilters(DEFAULT_BOOK_FILTERS)).toBe(false);
    expect(hasActiveBookFilters({ ...DEFAULT_BOOK_FILTERS, query: 'Faust' })).toBe(true);
    expect(hasActiveBookFilters({ ...DEFAULT_BOOK_FILTERS, language: 'German' })).toBe(true);
    expect(hasActiveBookFilters({ ...DEFAULT_BOOK_FILTERS, yearStart: 1850 })).toBe(true);
    expect(hasActiveBookFilters({ ...DEFAULT_BOOK_FILTERS, sort: 'oldest' })).toBe(true);

    expect(parseBookYear('1894')).toBe(1894);
    expect(parseBookYear(' 1920 ')).toBe(1920);
    expect(parseBookYear('99')).toBeUndefined();
    expect(parseBookYear('0123')).toBeUndefined();
    expect(parseBookYear('abcd')).toBeUndefined();
  });

  it('escapes quotes and backslashes in search queries and keeps mediatype:texts scope', () => {
    const query = buildBooksDiscoveryQuery({
      ...DEFAULT_BOOK_FILTERS,
      query: 'Goethe "Faust" \\ Part 1',
      language: 'German',
      yearStart: 1920,
      yearEnd: 1800,
    });

    expect(query).toContain('mediatype:texts');
    expect(query).toContain('Goethe \\"Faust\\" \\\\ Part 1');
    expect(query).toContain('language:("German" OR "de" OR "deu" OR "ger" OR "Deutsch")');
    expect(query).toContain('year:[1800 TO 1920]');
  });

  it('anchors filter-only browsing to verified book collections', () => {
    const query = buildBooksDiscoveryQuery({
      ...DEFAULT_BOOK_FILTERS,
      language: 'German',
      yearStart: 1900,
    });

    expect(query).toContain('mediatype:texts');
    expect(query).toContain(
      'collection:(gutenberg OR biodiversity OR library_of_congress OR iacl OR europeanlibraries)',
    );
    expect(query).toContain('year:[1900 TO *]');
  });

  it('maps publication sort orders cleanly', () => {
    expect(buildBooksDiscoverySort({ ...DEFAULT_BOOK_FILTERS, sort: 'popular' })).toEqual([
      '-downloads',
    ]);
    expect(buildBooksDiscoverySort({ ...DEFAULT_BOOK_FILTERS, sort: 'oldest' })).toEqual(['date']);
    expect(buildBooksDiscoverySort({ ...DEFAULT_BOOK_FILTERS, sort: 'newest' })).toEqual([
      '-publicdate',
    ]);
    expect(
      buildBooksDiscoverySort({ ...DEFAULT_BOOK_FILTERS, query: 'Darwin', sort: 'relevance' }),
    ).toEqual([]);
  });
});
