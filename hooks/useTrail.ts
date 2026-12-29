import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '@/hooks/useLanguage';
import { searchArchive } from '@/services/archiveService';
import type { ArchiveItemSummary } from '@/types';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
import { languageClause } from '@/utils/itemLanguages';
import { mixStops, type Trail } from '@/utils/trails';
import { fitToSuggest, LOOKED_AFTER } from '@/utils/trust';

const ROW_LENGTH = 16;
/** More than are shown, because copies of the same work fall out. */
const FINDS_PER_STOP = 12;
const HOUR_IN_MS = 60 * 60 * 1000;

const loadTrail = async (
  { stops }: Trail,
  language: string | undefined,
  signal: AbortSignal,
): Promise<ArchiveItemSummary[]> => {
  const clause = languageClause(language);
  const answers = await Promise.allSettled(
    stops.map((stop) => {
      const query = [stop, clause, LOOKED_AFTER].filter(Boolean).join(' AND ');
      return searchArchive(query, 1, ['-downloads'], undefined, FINDS_PER_STOP, { signal });
    }),
  );
  signal.throwIfAborted();
  const found = answers.flatMap((answer) =>
    answer.status === 'fulfilled' ? [fitToSuggest(answer.value.response.docs)] : [],
  );
  const failed = answers.find((answer) => answer.status === 'rejected');
  // One stop out of reach does not spoil the others.
  if (failed && found.every((finds) => finds.length === 0)) throw failed.reason;
  return mixStops(found, ROW_LENGTH);
};

/** The finds of a trail, all kinds mixed, if wanted in one language only. */
export const useTrail = (trail: Trail, language: string | undefined, isEnabled: boolean) => {
  const { t } = useLanguage();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['trail', trail.key, language],
    queryFn: ({ signal }) => loadTrail(trail, language, signal),
    staleTime: HOUR_IN_MS,
    enabled: isEnabled,
    retry: 0,
  });
  return {
    items: data ?? [],
    isLoading: isLoading || !isEnabled,
    error: error ? formatArchiveError(error, t) : null,
    refetch,
  };
};
