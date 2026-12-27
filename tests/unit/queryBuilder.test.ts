import { describe, expect, it } from 'vitest';
import { MediaType } from '@/types';
import { buildArchiveQuery, buildArchiveSort } from '@/utils/queryBuilder';

describe('buildArchiveQuery', () => {
  it.each([
    [{ yearStart: 1900, yearEnd: 1910 }, 'year:[1900 TO 1910]'],
    [{ yearStart: 1910, yearEnd: 1900 }, 'year:[1900 TO 1910]'],
    [{ yearStart: 1900 }, 'year:[1900 TO *]'],
    [{ yearEnd: 1910 }, 'year:[* TO 1910]'],
  ])('looks for the year of the work, not of the upload: %o', (facets, expected) => {
    expect(buildArchiveQuery({ facets })).toBe(expected);
  });

  it('joins words and filters', () => {
    const facets = { mediaType: new Set([MediaType.Movies, MediaType.Audio]), language: 'German' };
    expect(buildArchiveQuery({ text: ' moon ', facets })).toBe(
      '(moon) AND mediatype:(movies OR audio OR etree) AND language:("German" OR "de" OR "deu" OR "ger" OR "Deutsch")',
    );
  });
});

describe('buildArchiveSort', () => {
  it('leaves the order to the archive when there are words to match', () => {
    expect(buildArchiveSort(undefined, 'moon')).toEqual([]);
    expect(buildArchiveSort('relevance', 'moon')).toEqual([]);
  });

  it('puts popular finds first when only filters are set', () => {
    expect(buildArchiveSort('relevance', ' ')).toEqual(['-downloads']);
  });

  it('follows the chosen order', () => {
    expect(buildArchiveSort('newest', 'moon')).toEqual(['-publicdate']);
    expect(buildArchiveSort('oldest', 'moon')).toEqual(['date']);
  });
});
