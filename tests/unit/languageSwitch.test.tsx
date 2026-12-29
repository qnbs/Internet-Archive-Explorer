import { act, renderHook, waitFor } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Answer = () => void;
let german: { answer: Answer; fail: Answer }[] = [];

const texts = (language: string) =>
  new Response(JSON.stringify({ hello: language === 'de' ? 'Hallo' : 'Hello' }));

beforeEach(() => {
  german = [];
  localStorage.setItem('app-language', '"en"');
  vi.resetModules();
  vi.stubGlobal(
    'fetch',
    vi.fn((address: string) => {
      if (!address.includes('/de/')) return Promise.resolve(texts('en'));
      return new Promise((resolve, reject) => {
        german.push({
          answer: () => resolve(texts('de')),
          fail: () => reject(new Error('offline')),
        });
      });
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

const start = async () => {
  const { useLanguage } = await import('@/hooks/useLanguage');
  const store = createStore();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  );
  const seen: string[] = [];
  const { result } = renderHook(
    () => {
      const texts = useLanguage();
      seen.push(texts.t('common:hello'));
      return texts;
    },
    { wrapper },
  );
  await waitFor(() => expect(result.current.t('common:hello')).toBe('Hello'));
  seen.length = 0;
  return { result, seen };
};

describe('switching the language', () => {
  it('keeps the texts until the new ones are there', async () => {
    const { result, seen } = await start();
    act(() => result.current.setLanguage('de'));
    expect(result.current.t('common:hello')).toBe('Hello');
    // A screen reader takes the pronunciation from here.
    expect(document.documentElement.lang).toBe('en');
    act(() => {
      for (const { answer } of german) answer();
    });
    await waitFor(() => expect(result.current.t('common:hello')).toBe('Hallo'));
    expect(document.documentElement.lang).toBe('de');
    expect(new Set(seen)).toEqual(new Set(['Hello', 'Hallo']));
  });

  it('keeps the texts if the new ones cannot be loaded at all', async () => {
    const { result, seen } = await start();
    vi.mocked(fetch).mockRejectedValue(new Error('offline'));
    act(() => result.current.setLanguage('de'));
    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(new Set(seen)).toEqual(new Set(['Hello']));
    expect(document.documentElement.lang).toBe('en');
  });
});
