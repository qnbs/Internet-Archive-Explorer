import { useQuery } from '@tanstack/react-query';
import { useDebounce } from '@/hooks/useDebounce';
import { useLanguage } from '@/hooks/useLanguage';
import { searchArchive } from '@/services/archiveService';
import type { ArchiveItemSummary } from '@/types';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';

/**
 * Searches Archive.org texts for the Scriptorium "Add document" dialog via TanStack Query.
 */
export const useScriptoriumTextSearch = (rawQuery: string) => {
  const { t } = useLanguage();
  const debouncedQuery = useDebounce(rawQuery.trim(), 350);
  const escaped = debouncedQuery ? escapeArchiveQueryLiteral(debouncedQuery) : '';
  const luceneQuery = escaped ? `("${escaped}") AND mediatype:(texts)` : '';

  const query = useQuery<ArchiveItemSummary[], Error>({
    queryKey: ['scriptoriumSearch', luceneQuery],
    enabled: Boolean(luceneQuery),
    queryFn: async ({ signal }) => {
      const data = await searchArchive(luceneQuery, 1, [], undefined, 12, { signal });
      return data.response?.docs ?? [];
    },
    retry: false,
  });

  return {
    debouncedQuery,
    results: debouncedQuery ? (query.data ?? []) : [],
    isLoading: Boolean(debouncedQuery) && query.isLoading,
    error: query.error ? formatArchiveError(query.error, t) : null,
    refetch: () => void query.refetch(),
  };
};
