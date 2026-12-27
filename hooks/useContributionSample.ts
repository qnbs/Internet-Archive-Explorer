import { useQuery } from '@tanstack/react-query';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { searchArchive } from '@/services/archiveService';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';
import { buildArchiveQuery } from '@/utils/queryBuilder';
import { type Source, sampleQuery } from '@/utils/sourceGuide';

export const useContributionSample = (source: Source, uploader?: string, language?: string) => {
  const online = useOnlineStatus();
  const base = uploader
    ? `uploader:("${escapeArchiveQueryLiteral(uploader)}")`
    : sampleQuery(source);
  const query = buildArchiveQuery({ base, facets: { language } });
  const result = useQuery({
    queryKey: ['contributionSample', source.id, query],
    queryFn: async ({ signal }) => {
      const result = await searchArchive(query, 1, ['-publicdate'], undefined, 24, { signal });
      return result.response.docs;
    },
    enabled: online,
    refetchOnWindowFocus: false,
    staleTime: 300_000,
    gcTime: 300_000,
    retry: false,
  });
  return { ...result, online };
};
