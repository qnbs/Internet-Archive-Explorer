import { useSetAtom } from 'jotai';
import { useCallback } from 'react';
import { activeViewAtom } from '@/store/app';
import {
  addSearchHistoryAtom,
  facetsAtom,
  searchNavigationPendingAtom,
  searchQueryAtom,
} from '@/store/search';
import type { Facets } from '@/types';

export const useSearchAndGo = () => {
  const setSearchQuery = useSetAtom(searchQueryAtom);
  const setFacets = useSetAtom(facetsAtom);
  const setSearchNavigationPending = useSetAtom(searchNavigationPendingAtom);
  const setActiveView = useSetAtom(activeViewAtom);
  const addSearchHistory = useSetAtom(addSearchHistoryAtom);

  return useCallback(
    (query: string, newFacets?: Partial<Facets>) => {
      setSearchQuery(query);
      addSearchHistory(query);
      const defaultFacets: Facets = {
        mediaType: new Set(),
        availability: 'all',
      };
      setFacets({ ...defaultFacets, ...newFacets });
      setSearchNavigationPending(true);
      setActiveView('explore');
    },
    [setSearchQuery, addSearchHistory, setFacets, setSearchNavigationPending, setActiveView],
  );
};
