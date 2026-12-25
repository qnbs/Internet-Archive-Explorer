import { useAtom } from 'jotai';
import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { facetsAtom, searchNavigationPendingAtom, searchQueryAtom } from '@/store/search';
import type { Availability, Facets, MediaType } from '@/types';
import { acknowledgeSearchParams, patchSearchParams } from '@/utils/urlParamsSync';

const QUERY_PARAM = 'q';
const MEDIA_TYPE_PARAM = 'mediaType';
const AVAILABILITY_PARAM = 'availability';
const LANGUAGE_PARAM = 'language';
const YEAR_START_PARAM = 'yearStart';
const YEAR_END_PARAM = 'yearEnd';
const COLLECTION_PARAM = 'collection';

const SEARCH_PARAM_KEYS = [
  QUERY_PARAM,
  MEDIA_TYPE_PARAM,
  AVAILABILITY_PARAM,
  LANGUAGE_PARAM,
  YEAR_START_PARAM,
  YEAR_END_PARAM,
  COLLECTION_PARAM,
] as const;

const VALID_MEDIA_TYPES = new Set<string>([
  'audio',
  'movies',
  'texts',
  'image',
  'software',
  'collection',
  'data',
  'web',
]);

const VALID_AVAILABILITY = new Set<Availability>(['all', 'free', 'borrowable']);

function parseMediaTypeParam(value: string | null): Set<MediaType> {
  if (!value) return new Set<MediaType>();
  const types = value
    .split(',')
    .map((t) => t.trim())
    .filter((t) => VALID_MEDIA_TYPES.has(t));
  return new Set<MediaType>(types as MediaType[]);
}

function parseAvailabilityParam(value: string | null): Availability {
  if (value && VALID_AVAILABILITY.has(value as Availability)) {
    return value as Availability;
  }
  return 'all';
}

function parseNumberParam(value: string | null): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function facetsFromSearchParams(searchParams: URLSearchParams): Facets {
  return {
    mediaType: parseMediaTypeParam(searchParams.get(MEDIA_TYPE_PARAM)),
    availability: parseAvailabilityParam(searchParams.get(AVAILABILITY_PARAM)),
    language: searchParams.get(LANGUAGE_PARAM) ?? undefined,
    yearStart: parseNumberParam(searchParams.get(YEAR_START_PARAM)),
    yearEnd: parseNumberParam(searchParams.get(YEAR_END_PARAM)),
    collection: searchParams.get(COLLECTION_PARAM) ?? undefined,
  };
}

function isSameMediaType(a: Set<MediaType>, b: Set<MediaType>): boolean {
  if (a.size !== b.size) return false;
  for (const item of a) {
    if (!b.has(item)) return false;
  }
  return true;
}

function isSameFacets(a: Facets, b: Facets): boolean {
  return (
    isSameMediaType(a.mediaType, b.mediaType) &&
    a.availability === b.availability &&
    a.language === b.language &&
    a.yearStart === b.yearStart &&
    a.yearEnd === b.yearEnd &&
    a.collection === b.collection
  );
}

function getSearchParamsSlice(searchParams: URLSearchParams): string {
  const slice = new URLSearchParams();
  for (const key of SEARCH_PARAM_KEYS) {
    const value = searchParams.get(key);
    if (value !== null) {
      slice.set(key, value);
    }
  }
  return slice.toString();
}

function applySearchStateToParams(
  params: URLSearchParams,
  searchQuery: string,
  facets: Facets,
): void {
  if (searchQuery.trim()) {
    params.set(QUERY_PARAM, searchQuery.trim());
  } else {
    params.delete(QUERY_PARAM);
  }

  if (facets.mediaType.size > 0) {
    params.set(MEDIA_TYPE_PARAM, Array.from(facets.mediaType).join(','));
  } else {
    params.delete(MEDIA_TYPE_PARAM);
  }

  if (facets.availability !== 'all') {
    params.set(AVAILABILITY_PARAM, facets.availability);
  } else {
    params.delete(AVAILABILITY_PARAM);
  }

  if (facets.language) {
    params.set(LANGUAGE_PARAM, facets.language);
  } else {
    params.delete(LANGUAGE_PARAM);
  }

  if (facets.yearStart !== undefined) {
    params.set(YEAR_START_PARAM, String(facets.yearStart));
  } else {
    params.delete(YEAR_START_PARAM);
  }

  if (facets.yearEnd !== undefined) {
    params.set(YEAR_END_PARAM, String(facets.yearEnd));
  } else {
    params.delete(YEAR_END_PARAM);
  }

  if (facets.collection) {
    params.set(COLLECTION_PARAM, facets.collection);
  } else {
    params.delete(COLLECTION_PARAM);
  }
}

function getStateSearchSlice(searchQuery: string, facets: Facets): string {
  const next = new URLSearchParams();
  applySearchStateToParams(next, searchQuery, facets);
  return getSearchParamsSlice(next);
}

/**
 * Keeps the Explorer search query and facets in sync with the URL query string.
 *
 * Supported parameters:
 * - `?q=<query>`
 * - `?mediaType=audio,texts`
 * - `?availability=free|borrowable`
 * - `?language=<language>`
 * - `?yearStart=<year>&yearEnd=<year>`
 * - `?collection=<collection>`
 *
 * Empty/default values are removed from the URL. Only search-owned query parameters
 * are read and mutated so view/modal URL-sync hooks are never clobbered.
 */
export function useSearchUrlSync(): void {
  const [searchQuery, setSearchQuery] = useAtom(searchQueryAtom);
  const [facets, setFacets] = useAtom(facetsAtom);
  const [searchNavigationPending, setSearchNavigationPending] = useAtom(
    searchNavigationPendingAtom,
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const lastSynced = useRef<{
    query: string;
    facets: Facets;
    searchSlice: string;
    initialized: boolean;
  }>({
    query: searchQuery,
    facets,
    searchSlice: '',
    initialized: false,
  });

  useEffect(() => {
    acknowledgeSearchParams(searchParams.toString());
    const currentSearchSlice = getSearchParamsSlice(searchParams);

    if (searchNavigationPending) {
      const expectedSlice = getStateSearchSlice(searchQuery, facets);
      patchSearchParams(
        searchParams,
        setSearchParams,
        (params) => {
          applySearchStateToParams(params, searchQuery, facets);
        },
        { replace: true },
      );
      setSearchNavigationPending(false);
      lastSynced.current = {
        query: searchQuery,
        facets,
        searchSlice: expectedSlice,
        initialized: true,
      };
      return;
    }

    if (!lastSynced.current.initialized) {
      if (currentSearchSlice !== '') {
        const queryFromUrl = searchParams.get(QUERY_PARAM) ?? '';
        const facetsFromUrl = facetsFromSearchParams(searchParams);
        if (queryFromUrl !== searchQuery) {
          setSearchQuery(queryFromUrl);
        }
        if (!isSameFacets(facetsFromUrl, facets)) {
          setFacets(facetsFromUrl);
        }
        lastSynced.current = {
          query: queryFromUrl,
          facets: facetsFromUrl,
          searchSlice: currentSearchSlice,
          initialized: true,
        };
        return;
      }

      const expectedSlice = getStateSearchSlice(searchQuery, facets);
      if (expectedSlice !== '') {
        patchSearchParams(
          searchParams,
          setSearchParams,
          (params) => {
            applySearchStateToParams(params, searchQuery, facets);
          },
          { replace: true },
        );
      }
      lastSynced.current = {
        query: searchQuery,
        facets,
        searchSlice: expectedSlice,
        initialized: true,
      };
      return;
    }

    const paramsMatch = lastSynced.current.searchSlice === currentSearchSlice;
    const queryMatch = lastSynced.current.query === searchQuery;
    const facetsMatch = isSameFacets(lastSynced.current.facets, facets);

    if (paramsMatch && queryMatch && facetsMatch) {
      return;
    }

    if (!paramsMatch) {
      // URL search slice changed (back/forward, external navigation):
      // update atoms to match the URL.
      const queryFromUrl = searchParams.get(QUERY_PARAM) ?? '';
      const facetsFromUrl = facetsFromSearchParams(searchParams);
      if (queryFromUrl !== searchQuery) {
        setSearchQuery(queryFromUrl);
      }
      if (!isSameFacets(facetsFromUrl, facets)) {
        setFacets(facetsFromUrl);
      }
      lastSynced.current = {
        query: queryFromUrl,
        facets: facetsFromUrl,
        searchSlice: currentSearchSlice,
        initialized: true,
      };
      return;
    }

    // Atoms changed: update only the search parameters in the URL.
    const expectedSlice = getStateSearchSlice(searchQuery, facets);
    patchSearchParams(
      searchParams,
      setSearchParams,
      (params) => {
        applySearchStateToParams(params, searchQuery, facets);
      },
      { replace: true },
    );
    lastSynced.current = {
      query: searchQuery,
      facets,
      searchSlice: expectedSlice,
      initialized: true,
    };
  }, [
    searchParams,
    searchQuery,
    facets,
    searchNavigationPending,
    setSearchNavigationPending,
    setSearchQuery,
    setFacets,
    setSearchParams,
  ]);
}
