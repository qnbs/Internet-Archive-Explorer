import { useInfiniteQuery } from '@tanstack/react-query';
import { useInfiniteScroll } from '@/hooks/useInfiniteScroll';
import { useLanguage } from '@/hooks/useLanguage';
import type { ArchiveSearchResponse } from '@/types';
import { formatArchiveError } from '@/utils/archiveErrorMessage';

interface PagedListOptions {
  queryKey: readonly unknown[];
  pageSize: number;
  loadPage: (page: number, signal: AbortSignal) => Promise<ArchiveSearchResponse>;
  isEnabled?: boolean;
}

/** While the list grows, the archive can move a find to the next page. Each one is shown once. */
const readPages = (pages: ArchiveSearchResponse[] = []) => {
  const finds = pages.flatMap(({ response }) => response.docs);
  return {
    results: [...new Map(finds.map((find) => [find.identifier, find])).values()],
    totalResults: pages.length > 0 ? pages[0].response.numFound : 0,
  };
};

/**
 * A list of the archive that grows while scrolling. After a failure it keeps what it has, and only
 * a click asks for the missing page again. The result fits into `ResultsGrid`.
 */
export const usePagedList = ({ queryKey, pageSize, loadPage, isEnabled }: PagedListOptions) => {
  const { t } = useLanguage();
  const { data, error, isLoading, isFetchingNextPage, isFetchNextPageError, ...request } =
    useInfiniteQuery({
      queryKey,
      queryFn: ({ pageParam, signal }) => loadPage(pageParam, signal),
      enabled: isEnabled,
      initialPageParam: 1,
      getNextPageParam: ({ response }, pages) =>
        pages.length * pageSize < response.numFound ? pages.length + 1 : undefined,
    });

  const hasMore = request.hasNextPage && !isFetchNextPageError;
  const lastElementRef = useInfiniteScroll({
    isLoading: isFetchingNextPage,
    hasMore,
    onLoadMore: () => void request.fetchNextPage(),
    rootMargin: '400px',
  });

  return {
    ...readPages(data?.pages),
    /** Also true if only a later page has failed. */
    hasAnswer: !!data,
    isLoading,
    isLoadingMore: isFetchingNextPage,
    error: error ? formatArchiveError(error, t) : null,
    hasMore,
    lastElementRef,
    onRetry: () => void (isFetchNextPageError ? request.fetchNextPage() : request.refetch()),
  };
};
