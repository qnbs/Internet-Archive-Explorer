import { describe, expect, it } from 'vitest';
import { nameOfLanguage } from '@/components/search/filterOptions';
import { fileUrl, licenseName, toList, yearOfWork } from '@/utils/itemFacts';

describe('facts of a find', () => {
  it('knows the year of the work', () => {
    expect(yearOfWork({ year: '1902' })).toBe('1902');
    expect(yearOfWork({ date: '1959-02-17' })).toBe('1959');
    expect(yearOfWork({ year: '', date: '1959-02-17' })).toBe('1959');
    expect(yearOfWork({ year: 'unknown' })).toBeUndefined();
    expect(yearOfWork({})).toBeUndefined();
  });

  it.each([
    ['http://creativecommons.org/licenses/by-nc/3.0/', 'CC BY-NC 3.0'],
    ['http://creativecommons.org/licenses/publicdomain/', null],
    ['https://creativecommons.org/publicdomain/mark/1.0/', null],
    ['https://example.com/terms', undefined],
    ['https://example.com/creativecommons.org/licenses/by/4.0/', undefined],
    ['no address', undefined],
  ])('names the license %s', (url, expected) => {
    expect(licenseName(url)).toBe(expected);
  });

  it('keeps folders in file addresses', () => {
    expect(fileUrl('disk', 'side a/01 #1.mp3')).toBe(
      'https://archive.org/download/disk/side%20a/01%20%231.mp3',
    );
  });

  it('accepts one value or several', () => {
    expect(toList('one')).toEqual(['one']);
    expect(toList(['one', ' ', 'two'])).toEqual(['one', 'two']);
    expect(toList(undefined)).toEqual([]);
  });

  it.each([
    ['German', 'Deutsch'],
    ['eng', 'Englisch'],
    ['Klingon', 'Klingon'],
  ])('shows the language %s in the language of the app', (name, expected) => {
    expect(nameOfLanguage(name, 'de')).toBe(expected);
  });
});
