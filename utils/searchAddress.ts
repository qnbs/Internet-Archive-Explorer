import type { Availability, Facets, MediaType, SearchSort } from '@/types';

/**
 * The search in the address:
 * - `?q=<query>`
 * - `?mediaType=audio,texts`
 * - `?availability=free|borrowable`
 * - `?language=<language>`
 * - `?yearStart=<year>&yearEnd=<year>`
 * - `?collection=<collection>`
 * - `?sort=relevance|popular|newest|oldest`, without it the order from the settings counts
 */
const SEARCH_PARAMS = [
  'q',
  'mediaType',
  'availability',
  'language',
  'yearStart',
  'yearEnd',
  'collection',
  'sort',
] as const;

const MEDIA_TYPES = new Set<string>([
  'audio',
  'movies',
  'texts',
  'image',
  'software',
  'collection',
  'data',
  'web',
]);
const AVAILABILITIES = new Set<string>(['all', 'free', 'borrowable']);
const SORTS = new Set<string>(['relevance', 'popular', 'newest', 'oldest']);

const oneOf = <T extends string>(allowed: Set<string>, value: string | null): T | undefined =>
  value !== null && allowed.has(value) ? (value as T) : undefined;

const yearOf = (value: string | null): number | undefined => {
  const year = Number(value || Number.NaN);
  return Number.isFinite(year) && year >= 0 ? year : undefined;
};

export const readSearch = (params: URLSearchParams): { query: string; facets: Facets } => ({
  query: params.get('q') ?? '',
  facets: {
    mediaType: new Set(
      (params.get('mediaType') ?? '')
        .split(',')
        .map((type) => type.trim())
        .filter((type) => MEDIA_TYPES.has(type)) as MediaType[],
    ),
    availability: oneOf<Availability>(AVAILABILITIES, params.get('availability')) ?? 'all',
    language: params.get('language') ?? undefined,
    yearStart: yearOf(params.get('yearStart')),
    yearEnd: yearOf(params.get('yearEnd')),
    collection: params.get('collection') ?? undefined,
    sort: oneOf<SearchSort>(SORTS, params.get('sort')),
  },
});

/** Empty and default values take no place in the address. */
export const writeSearch = (params: URLSearchParams, query: string, facets: Facets): void => {
  const values: Record<(typeof SEARCH_PARAMS)[number], string | undefined> = {
    q: query.trim(),
    mediaType: [...facets.mediaType].join(','),
    availability: facets.availability === 'all' ? undefined : facets.availability,
    language: facets.language,
    yearStart: facets.yearStart?.toString(),
    yearEnd: facets.yearEnd?.toString(),
    collection: facets.collection,
    sort: facets.sort,
  };
  for (const key of SEARCH_PARAMS) {
    const value = values[key];
    if (value) params.set(key, value);
    else params.delete(key);
  }
};

/** Only the search of an address, always in the same order, so that two can be compared. */
export const searchPart = (params: URLSearchParams): string => {
  const part = new URLSearchParams();
  for (const key of SEARCH_PARAMS) {
    const value = params.get(key);
    if (value) part.set(key, value);
  }
  return part.toString();
};
