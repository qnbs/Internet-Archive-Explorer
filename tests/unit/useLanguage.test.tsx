import { renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useLanguage } from '@/hooks/useLanguage';

vi.mock('@/store/i18n', async () => {
  const { atom } = await import('jotai');
  return {
    languageAtom: atom('en'),
    textLanguageAtom: atom('en'),
    loadableTranslationsAtom: atom({
      state: 'hasData',
      data: {
        modals: {
          bookReader: {
            frame: 'Book reader: {{title}}',
          },
        },
      },
    }),
  };
});

describe('useLanguage', () => {
  it('preserves literal replacement sequences like $$ in interpolated titles', () => {
    const store = createStore();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <Provider store={store}>{children}</Provider>
    );
    const { result } = renderHook(() => useLanguage(), { wrapper });
    expect(result.current.t('modals:bookReader.frame', { title: 'Cash $$ & $&' })).toBe(
      'Book reader: Cash $$ & $&',
    );
  });
});
