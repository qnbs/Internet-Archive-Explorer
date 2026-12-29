import { useQuery } from '@tanstack/react-query';
import { getItemMetadata } from '@/services/archiveService';
import type { ArchiveMetadata } from '@/types';

/** The full record of a find. Every place that asks for it shares one answer. */
export const useItemMetadata = (identifier: string, known?: ArchiveMetadata | null) =>
  useQuery({
    queryKey: ['metadata', identifier],
    queryFn: ({ signal }) => getItemMetadata(identifier, { signal }),
    enabled: Boolean(identifier) && !known,
    initialData: known ?? undefined,
  });
