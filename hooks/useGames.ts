import { useInfiniteQuery } from '@tanstack/react-query';
import { useInfiniteScroll } from '@/hooks/useInfiniteScroll';
import { searchArchive } from '@/services/archiveService';
import type { ArchiveSearchResponse } from '@/types';
import { buildGameQuery, type GameFilters } from '@/utils/games';

const PAGE_SIZE = 30;

/** While the list grows, the archive can move a game to the next page. Each one is shown once. */
const readPages = (pages: ArchiveSearchResponse[] = []) => {
  const games = pages.flatMap(({ response }) => response.docs);
  return {
    games: [...new Map(games.map((game) => [game.identifier, game])).values()],
    total: pages.length > 0 ? pages[0].response.numFound : 0,
  };
};

/** All games that match the filters, the most popular first, page by page. */
export const useGames = (filters: GameFilters) => {
  const query = buildGameQuery(filters);
  const { data, error, isLoading, isFetchingNextPage, isFetchNextPageError, ...request } =
    useInfiniteQuery({
      queryKey: ['games', query],
      queryFn: ({ pageParam, signal }) =>
        searchArchive(query, pageParam, ['-downloads'], undefined, PAGE_SIZE, { signal }),
      initialPageParam: 1,
      getNextPageParam: ({ response }, pages) =>
        pages.length * PAGE_SIZE < response.numFound ? pages.length + 1 : undefined,
    });

  const lastElementRef = useInfiniteScroll({
    isLoading: isFetchingNextPage,
    // After a failure only a click asks again. Otherwise the list would ask without end.
    hasMore: request.hasNextPage && !isFetchNextPageError,
    onLoadMore: () => void request.fetchNextPage(),
    rootMargin: '400px',
  });

  return {
    ...readPages(data?.pages),
    isBusy: isLoading || isFetchingNextPage,
    /** Also true if only a later page has failed. */
    hasAnswer: !!data,
    error: error?.message ?? null,
    retry: () => void (isFetchNextPageError ? request.fetchNextPage() : request.refetch()),
    lastElementRef,
  };
};
