import { getDefaultStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const answer = vi.fn<(namespace: string, language: string) => unknown>();
const asked = () => answer.mock.calls.map(([namespace, language]) => `${language}/${namespace}`);

describe('texts that belong to one area', () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
    answer
      .mockReset()
      .mockImplementation((namespace, language) => ({ title: language + namespace }));
    vi.stubGlobal(
      'fetch',
      vi.fn(async (address: string) => {
        const [, language, namespace] = /locales\/(\w+)\/(\w+)\.json/.exec(address) ?? [];
        return new Response(JSON.stringify(answer(namespace, language)));
      }),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  const start = async () => {
    const i18n = await import('@/store/i18n');
    const store = getDefaultStore();
    store.set(i18n.languageAtom, 'en');
    await i18n.loadTranslations('en');
    const texts = () => {
      const shown = store.get(i18n.loadableTranslationsAtom);
      return shown.state === 'hasData' ? (shown.data as Record<string, { title: string }>) : {};
    };
    return { ...i18n, store, texts };
  };

  it('are not loaded at the start, but before the area opens', async () => {
    const { loadAreaTexts, texts } = await start();
    expect(asked()).not.toContain('en/help');
    await loadAreaTexts('help');
    expect(texts().help.title).toBe('enhelp');
    expect(asked().filter((name) => name === 'en/help')).toHaveLength(1);
    expect(asked().filter((name) => name === 'en/common')).toHaveLength(1);
  });

  it('follow the language, also back to one that was loaded without them', async () => {
    const { loadAreaTexts, languageAtom, store, texts } = await start();
    store.set(languageAtom, 'de');
    await vi.waitFor(() => expect(texts().common.title).toBe('decommon'));
    await loadAreaTexts('help');
    expect(texts().help.title).toBe('dehelp');
    store.set(languageAtom, 'en');
    await vi.waitFor(() => expect(texts().common.title).toBe('encommon'));
    expect(texts().help.title).toBe('enhelp');
  });

  it('do not break the other texts when they fail', async () => {
    const { loadAreaTexts, languageAtom, store, texts } = await start();
    answer.mockImplementation((namespace, language) =>
      namespace === 'help' ? 'broken' : { title: language + namespace },
    );
    await expect(loadAreaTexts('help')).rejects.toThrow();
    store.set(languageAtom, 'de');
    await vi.waitFor(() => expect(texts().common.title).toBe('decommon'));
  });
});
