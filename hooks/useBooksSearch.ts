import { useInfiniteQuery } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { useDebounce } from '@/hooks/useDebounce';
import { useInfiniteScroll } from '@/hooks/useInfiniteScroll';
import { useLanguage } from '@/hooks/useLanguage';
import { searchArchive } from '@/services/archiveService';
import type { ArchiveItemSummary, ArchiveSearchResponse, BookDiscoveryFilters } from '@/types';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
import {
  buildBooksDiscoveryQuery,
  buildBooksDiscoverySort,
  hasActiveBookFilters,
} from '@/utils/bookDiscovery';

const PAGE_SIZE = 24;

const dedupeItems = (pages: readonly ArchiveSearchResponse[]): ArchiveItemSummary[] => {
  const seen = new Set<string>();
  const unique: ArchiveItemSummary[] = [];
  for (const page of pages) {
    for (const item of page.response?.docs ?? []) {
      if (!seen.has(item.identifier)) {
        seen.add(item.identifier);
        unique.push(item);
      }
    }
  }
  return unique;
};

/**
 * Scoped book discovery query for BooksView.
 * Isolates stale responses via queryKey + AbortSignal and deduplicates identifiers across pages.
 */
export const useBooksSearch = (filters: BookDiscoveryFilters) => {
  const { t } = useLanguage();
  const debouncedQuery = useDebounce(filters.query, 350);

  const effectiveFilters = useMemo<BookDiscoveryFilters>(
    () => ({ ...filters, query: debouncedQuery }),
    [filters, debouncedQuery],
  );
  const isActive = hasActiveBookFilters(effectiveFilters);
  const queryString = useMemo(
    () => (isActive ? buildBooksDiscoveryQuery(effectiveFilters) : ''),
    [effectiveFilters, isActive],
  );
  const sorts = useMemo(() => buildBooksDiscoverySort(effectiveFilters), [effectiveFilters]);

  const query = useInfiniteQuery<ArchiveSearchResponse, Error>({
    queryKey: ['booksSearch', queryString, sorts],
    enabled: isActive && Boolean(queryString),
    queryFn: ({ pageParam, signal }) =>
      searchArchive(queryString, pageParam as number, sorts, undefined, PAGE_SIZE, { signal }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const total = lastPage.response?.numFound ?? 0;
      const loaded = allPages.reduce((sum, page) => sum + (page.response?.docs?.length ?? 0), 0);
      return loaded < total ? allPages.length + 1 : undefined;
    },
  });

  const results = useMemo(() => dedupeItems(query.data?.pages ?? []), [query.data?.pages]);
  const totalResults = query.data?.pages[0]?.response?.numFound ?? 0;
  const hasMore = query.hasNextPage ?? false;

  const handleLoadMore = useCallback(() => {
    if (!query.isFetchingNextPage && query.hasNextPage) {
      void query.fetchNextPage();
    }
  }, [query]);

  const handleRetry = useCallback(() => {
    void (query.isFetchNextPageError ? query.fetchNextPage() : query.refetch());
  }, [query]);

  const lastElementRef = useInfiniteScroll({
    isLoading: query.isFetchingNextPage,
    hasMore,
    onLoadMore: handleLoadMore,
    rootMargin: '400px',
  });

  return {
    isActive,
    results,
    totalResults,
    isLoading: query.isLoading,
    isLoadingMore: query.isFetchingNextPage,
    error: query.error ? formatArchiveError(query.error, t) : null,
    hasMore,
    lastElementRef,
    handleRetry,
  };
};
