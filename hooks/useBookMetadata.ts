import { useQuery } from '@tanstack/react-query';
import { getItemMetadata } from '@/services/archiveService';
import type { ArchiveMetadata } from '@/types';

/**
 * Fetches Archive.org item metadata through the shared `['metadata', identifier]` TanStack Query
 * cache, reusing any metadata already loaded by ItemDetailModal.
 */
export const useBookMetadata = (identifier: string, initialMetadata?: ArchiveMetadata | null) => {
  const query = useQuery<ArchiveMetadata, Error>({
    queryKey: ['metadata', identifier],
    queryFn: ({ signal }) => getItemMetadata(identifier, { signal }),
    enabled: Boolean(identifier) && !initialMetadata,
    initialData: initialMetadata ?? undefined,
    retry: false,
  });

  return {
    metadata: query.data ?? null,
    isLoading: query.isLoading && !query.data,
  };
};
