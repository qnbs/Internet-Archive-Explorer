import { atom } from 'jotai';
import type { Facets, MediaType } from '@/types';
import { activeViewAtom } from './app';
import { safeAtomWithStorage } from './safeStorage';
import { rememberFiltersAtom } from './settings';

export const STORAGE_KEYS = {
  searchHistory: 'app-search-history',
  lastFilters: 'search-last-filters',
  uploadsOrder: 'uploads-order',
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

interface LastFilters {
  mediaType: MediaType[];
  yearStart?: number;
  yearEnd?: number;
}

const lastFiltersAtom = safeAtomWithStorage<LastFilters | null>(STORAGE_KEYS.lastFilters, null);

/** Somebody picks or removes filters. Kinds and years are kept for later if they asked for it. */
export const changeFacetsAtom = atom(null, (get, set, changes: Partial<Facets>) => {
  const facets = { ...get(facetsAtom), ...changes };
  set(facetsAtom, facets);
  if (!get(rememberFiltersAtom)) return;
  const { mediaType, yearStart, yearEnd } = facets;
  set(lastFiltersAtom, { mediaType: [...mediaType], yearStart, yearEnd });
});

/** The words of the search field. The first ones of a new search bring the kept filters back. */
export const typeSearchAtom = atom(
  (get) => get(searchQueryAtom),
  (get, set, words: string) => {
    const isNew = !get(hasActiveSearchAtom) && words.trim() !== '';
    const last = get(rememberFiltersAtom) ? get(lastFiltersAtom) : null;
    set(searchQueryAtom, words);
    if (!isNew || !last) return;
    set(facetsAtom, (old) => ({ ...old, ...last, mediaType: new Set(last.mediaType) }));
  },
);

/** The order of the uploads in a profile, kept if somebody asked for it. */
export const uploadsOrderAtom = safeAtomWithStorage<{ sort: string; direction: 'asc' | 'desc' }>(
  STORAGE_KEYS.uploadsOrder,
  { sort: 'downloads', direction: 'desc' },
);

/** All finds were asked for, without words or filters. */
export const isBrowsingAllAtom = atom(false);

export const clearFiltersAtom = atom(null, (_get, set) => {
  set(changeFacetsAtom, {
    ...defaultFacets,
    yearStart: undefined,
    yearEnd: undefined,
    collection: undefined,
  });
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

/** A new search with words that somebody typed outside of the search field. */
export const startSearchAtom = atom(null, (_get, set, words: string) => {
  set(leaveSearchAtom);
  set(typeSearchAtom, words);
  set(addSearchHistoryAtom, words);
  set(searchNavigationPendingAtom, true);
  set(activeViewAtom, 'explore');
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
