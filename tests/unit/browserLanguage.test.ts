import { createStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const originalLanguages = Object.getOwnPropertyDescriptor(Navigator.prototype, 'languages');
const originalLanguage = Object.getOwnPropertyDescriptor(Navigator.prototype, 'language');

function mockNavigatorLanguages(languages: readonly string[], language = languages[0] ?? '') {
  Object.defineProperty(window.navigator, 'languages', {
    configurable: true,
    value: languages,
  });
  Object.defineProperty(window.navigator, 'language', {
    configurable: true,
    value: language,
  });
}

describe('i18n browser language detection on first launch', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  afterEach(() => {
    if (originalLanguages) {
      Object.defineProperty(Navigator.prototype, 'languages', originalLanguages);
    }
    if (originalLanguage) {
      Object.defineProperty(Navigator.prototype, 'language', originalLanguage);
    }
    delete (window.navigator as Partial<Navigator> & { languages?: readonly string[] }).languages;
    delete (window.navigator as Partial<Navigator> & { language?: string }).language;
  });

  it('picks German on first launch when browser language is de-DE and storage is empty', async () => {
    mockNavigatorLanguages(['de-DE', 'en-US'], 'de-DE');

    const { languageAtom } = await import('@/store/i18n');
    const store = createStore();

    expect(store.get(languageAtom)).toBe('de');
  });

  it('picks first supported language in navigator.languages priority order', async () => {
    mockNavigatorLanguages(['fr-FR', 'de-AT', 'en-US'], 'fr-FR');

    const { languageAtom } = await import('@/store/i18n');
    const store = createStore();

    expect(store.get(languageAtom)).toBe('de');
  });

  it('falls back to English when no browser language is supported', async () => {
    mockNavigatorLanguages(['ja-JP', 'fr-FR'], 'ja-JP');

    const { languageAtom } = await import('@/store/i18n');
    const store = createStore();

    expect(store.get(languageAtom)).toBe('en');
  });

  it('preserves an explicitly stored language preference over browser language', async () => {
    mockNavigatorLanguages(['de-DE'], 'de-DE');
    localStorage.setItem('app-language', JSON.stringify('en'));

    const { languageAtom } = await import('@/store/i18n');
    const store = createStore();
    const unsub = store.sub(languageAtom, () => undefined);

    expect(store.get(languageAtom)).toBe('en');
    unsub();
  });

  it('knows the stored language before the first render', async () => {
    mockNavigatorLanguages(['en-US'], 'en-US');
    localStorage.setItem('app-language', JSON.stringify('de'));

    const { languageAtom } = await import('@/store/i18n');

    // Nothing is mounted yet. The app loads its texts at this moment.
    expect(createStore().get(languageAtom)).toBe('de');
  });

  it('switches language live on browser languagechange when set to system', async () => {
    mockNavigatorLanguages(['en-US'], 'en-US');

    const { languageAtom, languagePreferenceAtom } = await import('@/store/i18n');
    const store = createStore();
    const unsub = store.sub(languageAtom, () => undefined);

    expect(store.get(languagePreferenceAtom)).toBe('system');
    expect(store.get(languageAtom)).toBe('en');

    mockNavigatorLanguages(['de-AT', 'en-US'], 'de-AT');
    window.dispatchEvent(new Event('languagechange'));
    expect(store.get(languageAtom)).toBe('de');

    mockNavigatorLanguages(['ja-JP'], 'ja-JP');
    window.dispatchEvent(new Event('languagechange'));
    expect(store.get(languageAtom)).toBe('en');

    unsub();
  });

  it('ignores browser languagechange when an explicit language is pinned, and resumes on system', async () => {
    mockNavigatorLanguages(['en-US'], 'en-US');
    localStorage.setItem('app-language', JSON.stringify('de'));

    const { languageAtom, languagePreferenceAtom } = await import('@/store/i18n');
    const store = createStore();
    const unsub = store.sub(languageAtom, () => undefined);

    expect(store.get(languageAtom)).toBe('de');
    mockNavigatorLanguages(['en-GB'], 'en-GB');
    window.dispatchEvent(new Event('languagechange'));
    expect(store.get(languageAtom)).toBe('de');

    store.set(languagePreferenceAtom, 'system');
    expect(store.get(languageAtom)).toBe('en');

    mockNavigatorLanguages(['de-CH'], 'de-CH');
    window.dispatchEvent(new Event('languagechange'));
    expect(store.get(languageAtom)).toBe('de');

    unsub();
  });
});
