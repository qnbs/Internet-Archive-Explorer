import { usePagedList } from '@/hooks/usePagedList';
import { searchArchive } from '@/services/archiveService';
import { buildGameQuery, type GameFilters } from '@/utils/games';

const PAGE_SIZE = 30;

/** All games that match the filters, the most popular first, page by page. */
export const useGames = (filters: GameFilters) => {
  const query = buildGameQuery(filters);
  return usePagedList({
    queryKey: ['games', query],
    pageSize: PAGE_SIZE,
    loadPage: (page, signal) =>
      searchArchive(query, page, ['-downloads'], undefined, PAGE_SIZE, { signal }),
  });
};
