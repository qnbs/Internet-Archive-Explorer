import { atom } from 'jotai';
import type { Facets, MediaType } from '@/types';
import { safeAtomWithStorage } from './safeStorage';

export const STORAGE_KEYS = {
  searchHistory: 'app-search-history',
};

// --- View-Specific Search State Atoms ---
export const searchQueryAtom = atom('');
export const profileSearchQueryAtom = atom('');
/** Filters contributors on Uploader Hub (header bar + sidebar stay in sync). */
export const uploaderHubSearchQueryAtom = atom('');
export const searchNavigationPendingAtom = atom(false);

// --- Facets for Explorer Search ---
export const defaultFacets: Facets = {
  mediaType: new Set<MediaType>(),
  availability: 'all',
  language: undefined,
};

export const facetsAtom = atom<Facets>(defaultFacets);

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
