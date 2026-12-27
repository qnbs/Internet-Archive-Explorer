import { describe, expect, it } from 'vitest';
import { matchChoices } from '@/utils/choiceOptions';
import {
  foldLanguage,
  hasItemLanguage,
  itemLanguageValues,
  languageClause,
  languageOptions,
  nameOfLanguage,
} from '@/utils/itemLanguages';
import { buildArchiveQuery } from '@/utils/queryBuilder';
import { BOOK_SHELVES } from '@/utils/shelves';

describe('language metadata across views', () => {
  it('keeps language optional, including for old local finds', () => {
    expect(languageClause('  ')).toBeUndefined();
    expect(buildArchiveQuery({ facets: {} })).toBe('');
    expect(hasItemLanguage(undefined)).toBe(true);
    expect(hasItemLanguage(undefined, 'und')).toBe(false);
    expect(hasItemLanguage('zxx', 'und')).toBe(false);
    expect(hasItemLanguage('mul', 'English')).toBe(false);
    expect(itemLanguageValues([null, ' ', 1, {}, 'ger; English|fr'])).toEqual([
      'ger',
      'English',
      'fr',
    ]);
  });

  it('groups known names while preserving unknown and regional values', () => {
    expect(
      itemLanguageValues(['de, eng', 'ger', 'deu', 'Deutsch', 'qaa-X', 'pt_BR', 'pt-BR']),
    ).toEqual(['de', 'eng', 'qaa-X', 'pt_BR']);
    expect(itemLanguageValues('Greek, Ancient')).toEqual(['Greek, Ancient']);
    expect(nameOfLanguage('ger', 'de')).toBe('Deutsch');
    expect(nameOfLanguage('tw', 'en')).toBe('Twi');
    expect(nameOfLanguage('ii', 'de')).toBe('Sichuan-Yi');
    expect(nameOfLanguage('yi', 'en')).toBe('Yiddish');
    expect(nameOfLanguage('ger', 'en')).toBe('German');
    expect(nameOfLanguage('gsw', 'de')).toBe('Schweizerdeutsch');
    expect(nameOfLanguage('syc', 'en')).toBe('Classical Syriac');
    expect(hasItemLanguage('Classical Syriac', 'syc')).toBe(true);
    expect(languageClause('syc')).toContain('"Classical Syriac"');
    expect(nameOfLanguage('Unknown local dialect', 'de')).toBe('Unknown local dialect');
    expect(languageClause('de')).toBe(languageClause('German'));
    expect(languageClause('Swiss custom')).toBe('language:("Swiss custom")');
    expect(languageClause('pt-BR')).toBe('language:("pt-BR" OR "pt_BR")');
    expect(hasItemLanguage(['fre', 'ger'], 'Deutsch')).toBe(true);
    expect(hasItemLanguage('pt-PT', 'pt-BR')).toBe(false);
    expect(hasItemLanguage('pt_BR', 'pt-BR')).toBe(true);
    expect(BOOK_SHELVES.find((s) => s.language === 'German')?.query).toContain(
      languageClause('de'),
    );
  });

  it('retains explicit values from links, including unknown languages', () => {
    const choices = languageOptions('de', 'ger');
    expect(choices.filter((c) => c.code === 'de').map((c) => c.value)).toEqual(['ger']);
    expect(languageOptions('en', 'qaa-Test').map((c) => c.value)).toContain('qaa-Test');
    expect(new Set(choices.map((c) => c.value)).size).toBe(choices.length);
  });

  it('supports scripts, autonyms and identifiers without changing the app language', () => {
    const choices = languageOptions('de');
    const topCode = (query: string) => matchChoices(choices, query, true)[0]?.code;
    expect(choices.length).toBe(222);
    const expected: Array<[string, string]> = [
      ['العربية', 'ar'],
      ['日本語', 'ja'],
      ['中文', 'zh'],
      ['हिन्दी', 'hi'],
      ['Українська', 'uk'],
      ['francais', 'fr'],
      ['fre', 'fr'],
      ['fra', 'fr'],
      ['ger', 'de'],
      ['gsw', 'gsw'],
      ['nds', 'nds'],
      ['syc', 'syc'],
      ['Classical Syriac', 'syc'],
    ];
    for (const [query, code] of expected) {
      expect(topCode(query)).toBe(code);
    }
    expect(matchChoices(choices, 'xyz-local', true)[0]?.custom).toBe(true);
    expect(matchChoices(choices, 'xyz-local', false)).toEqual([]);
    expect(foldLanguage('हिन्दी')).toBe('हिन्दी');
  });

  it('keeps regional/script variants distinct, strips bidi/control chars, and escapes quotes/backslashes', () => {
    expect(languageClause('pt_PT')).toBe('language:("pt_PT" OR "pt-PT")');
    expect(languageClause('zh-Hant')).toBe('language:("zh-Hant" OR "zh_Hant")');
    expect(hasItemLanguage('zh-Hans', 'zh-Hant')).toBe(false);
    expect(hasItemLanguage('zh_Hant', 'zh-Hant')).toBe(true);
    expect(languageClause('\u202eGerman\u0007')).toBe(languageClause('German'));
    expect(languageClause('Quote "A" \\ B')).toBe('language:("Quote \\"A\\" \\\\ B")');
    expect(itemLanguageValues(['\u202efre\u202c', '日本語'])).toEqual(['fre', '日本語']);
  });
});
