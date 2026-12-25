import { describe, expect, it } from 'vitest';
import { nameOfLanguage } from '@/components/search/filterOptions';

describe('language names', () => {
  it.each([
    ['German', 'Deutsch'],
    ['Klingon', 'Klingon'],
    ['constructor', 'constructor'],
  ])('shows %s as %s', (name, expected) => {
    expect(nameOfLanguage(name, 'de')).toBe(expected);
  });
});
