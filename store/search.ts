import { atom } from 'jotai';
import type { Facets, MediaType } from '@/types';
import { activeViewAtom } from './app';
import { safeAtomWithStorage } from './safeStorage';

export const STORAGE_KEYS = {
  searchHistory: 'app-search-history',
};

// --- View-Specific Search State Atoms ---
export const searchQueryAtom = atom('');
export const profileSearchQueryAtom = atom('');
/** Filters contributors on Uploader Hub (header bar + sidebar stay in sync). */
export const uploaderHubSearchQueryAtom = atom('');
/** A search was sent off. The next one gets its own step in the history. */
export const searchNavigationPendingAtom = atom(false);

// --- Facets for Explorer Search ---
export const defaultFacets: Facets = {
  mediaType: new Set<MediaType>(),
  availability: 'all',
  language: undefined,
};

export const facetsAtom = atom<Facets>(defaultFacets);

/** How many filters narrow the search. The order of the finds is not a filter. */
export const activeFilterCountAtom = atom((get) => {
  const facets = get(facetsAtom);
  const others = [
    facets.language,
    facets.collection,
    facets.yearStart || facets.yearEnd,
    facets.availability !== 'all',
  ];
  return facets.mediaType.size + others.filter(Boolean).length;
});

export const hasActiveSearchAtom = atom(
  (get) => get(searchQueryAtom).trim() !== '' || get(activeFilterCountAtom) > 0,
);

/** All finds were asked for, without words or filters. */
export const isBrowsingAllAtom = atom(false);

export const clearFiltersAtom = atom(null, (_get, set) => {
  set(facetsAtom, ({ sort }) => ({ ...defaultFacets, sort }));
});

/** Goes to the finds from any view. */
export const showResultsAtom = atom(null, (get, set) => {
  set(isBrowsingAllAtom, true);
  set(searchNavigationPendingAtom, true);
  if (get(activeViewAtom) !== 'explore') set(activeViewAtom, 'explore');
});

/** Back to the start page. */
export const leaveSearchAtom = atom(null, (_get, set) => {
  set(searchQueryAtom, '');
  set(facetsAtom, defaultFacets);
  set(isBrowsingAllAtom, false);
});

// --- Search History ---
export const searchHistoryAtom = safeAtomWithStorage<string[]>(STORAGE_KEYS.searchHistory, []);

export const addSearchHistoryAtom = atom(null, (get, set, query: string) => {
  const sanitizedQuery = query.trim();
  if (!sanitizedQuery) return;
  const newHistory = [
    sanitizedQuery,
    ...get(searchHistoryAtom).filter((item) => item.toLowerCase() !== sanitizedQuery.toLowerCase()),
  ].slice(0, 20);
  set(searchHistoryAtom, newHistory);
});

export const clearSearchHistoryAtom = atom(null, (_get, set) => {
  set(searchHistoryAtom, []);
});
