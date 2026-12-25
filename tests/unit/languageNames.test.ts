import { describe, expect, it } from 'vitest';
import { languageOptions, nameOfLanguage } from '@/components/search/filterOptions';

describe('language names', () => {
  it.each([
    ['German', 'Deutsch'],
    ['Klingon', 'Klingon'],
    ['constructor', 'constructor'],
  ])('shows %s as %s', (name, expected) => {
    expect(nameOfLanguage(name, 'de')).toBe(expected);
  });

  it('keeps a language from a link in the list', () => {
    const values = (chosen?: string) => languageOptions('de', chosen).map(({ value }) => value);
    expect(values('Greek')).toContain('Greek');
    expect(values('German')).toHaveLength(values().length);
  });
});
