import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getDefaultStore } from 'jotai';
import { useLanguage } from '@/hooks/useLanguage';
import { searchArchive } from '@/services/archiveService';
import {
  buildSearchCacheKey,
  getCachedSearchEntry,
  setCachedSearchResult,
} from '@/services/searchCache';
import { lastCacheAgeAtom } from '@/store/cacheAge';
import type { ArchiveItemSummary } from '@/types';
import { formatArchiveError } from '@/utils/archiveErrorMessage';

const jotaiStore = getDefaultStore();

export type ArchivalItemsPayload = {
  items: ArchiveItemSummary[];
  /** Set when results are served from IndexedDB while offline. */
  offlineCachedAt: number | null;
  numFound: number | null;
};

/**
 * TanStack Query v5 hook: fetches a list of archival items for carousels / grids.
 * Results are persisted to IndexedDB; offline reads skip network refresh.
 */
export const useArchivalItems = (query: string, limit = 15, sorts: string[] = ['-downloads']) => {
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const sortKey = sorts.join(',');

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery<
    ArchivalItemsPayload,
    Error
  >({
    queryKey: ['archivalItems', query, limit, sortKey],
    queryFn: async ({ signal }) => {
      const cacheKey = buildSearchCacheKey('archivalItems', query, 1, sorts, limit);

      const cachedEntry = await getCachedSearchEntry(cacheKey);
      // An empty answer from earlier is no help, and would hide that a new search fails.
      if (cachedEntry?.data.response?.docs?.length) {
        jotaiStore.set(lastCacheAgeAtom, cachedEntry.cachedAt);
        const offline = typeof navigator !== 'undefined' && !navigator.onLine;
        if (!offline) {
          searchArchive(query, 1, sorts, undefined, limit)
            .then((fresh) => {
              setCachedSearchResult(cacheKey, fresh);
              queryClient.setQueryData<ArchivalItemsPayload>(
                ['archivalItems', query, limit, sortKey],
                {
                  items: fresh.response?.docs ?? [],
                  offlineCachedAt: null,
                  numFound: fresh.response?.numFound ?? null,
                },
              );
            })
            .catch(() => undefined);
        }
        return {
          items: cachedEntry.data.response?.docs ?? [],
          offlineCachedAt: offline ? cachedEntry.cachedAt : null,
          numFound: cachedEntry.data.response?.numFound ?? null,
        };
      }

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        throw new Error('Offline and nothing stored.');
      }

      const result = await searchArchive(query, 1, sorts, undefined, limit, { signal });
      await setCachedSearchResult(cacheKey, result);
      jotaiStore.set(lastCacheAgeAtom, Date.now());
      return {
        items: result.response?.docs ?? [],
        offlineCachedAt: null,
        numFound: result.response?.numFound ?? null,
      };
    },
    enabled: Boolean(query),
  });

  return {
    items: data?.items ?? [],
    offlineCachedAt: data?.offlineCachedAt ?? null,
    numFound: data?.numFound ?? null,
    isLoading,
    isFetching,
    error: isError ? formatArchiveError(error, t) : null,
    refetch,
  };
};
