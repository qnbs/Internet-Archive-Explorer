import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { useNavigation } from '@/hooks/useNavigation';
import { activeViewAtom } from '@/store/app';
import { isBrowsingAllAtom, searchQueryAtom, showResultsAtom } from '@/store/search';

const setup = () => {
  const store = createStore();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  );
  return { store, ...renderHook(() => useNavigation(), { wrapper }) };
};

describe('way to the start page', () => {
  it('leads from the search results to the start page', () => {
    const { store, result } = setup();
    store.set(searchQueryAtom, 'moon');
    act(() => result.current.navigateTo('explore'));
    expect(store.get(searchQueryAtom)).toBe('');
  });

  it('keeps the search when coming back from another area', () => {
    const { store, result } = setup();
    act(() => {
      store.set(activeViewAtom, 'movies');
      store.set(searchQueryAtom, 'moon');
    });
    act(() => result.current.navigateTo('explore'));
    expect(store.get(searchQueryAtom)).toBe('moon');
  });

  it('does not stay in the list of all finds', () => {
    const { store, result } = setup();
    act(() => store.set(showResultsAtom));
    act(() => result.current.navigateTo('movies'));
    act(() => result.current.navigateTo('explore'));
    expect(store.get(isBrowsingAllAtom)).toBe(false);
  });
});
