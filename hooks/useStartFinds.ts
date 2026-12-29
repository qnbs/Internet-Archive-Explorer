import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { searchArchive } from '@/services/archiveService';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
import {
  type CachedHubItems,
  loadPopularFinds,
  persistPopularFinds,
} from '@/utils/offlineHubCache';
import { addedOnQuery, mixKinds, START_SOURCES } from '@/utils/startFinds';
import { fitToSuggest } from '@/utils/trust';

const ROW_LENGTH = 15;
/** Some more than needed, for finds that are missing elsewhere. */
const FINDS_PER_SOURCE = 6;
const ADDED_FINDS = 60;
const HOUR_IN_MS = 60 * 60 * 1000;

interface PopularFinds extends Pick<CachedHubItems, 'items'> {
  /** Set when these are the stored finds from an earlier visit. */
  savedAt: number | null;
}

/** An earlier version may have stored finds that no longer belong here. */
const loadStored = async (): Promise<PopularFinds | null> => {
  const stored = await loadPopularFinds();
  const items = fitToSuggest(stored?.items ?? []);
  return stored && items.length > 0 ? { ...stored, items } : null;
};

const loadPopular = async (signal: AbortSignal): Promise<PopularFinds> => {
  const answers = await Promise.allSettled(
    START_SOURCES.map((source) =>
      searchArchive(source, 1, ['-week'], undefined, FINDS_PER_SOURCE, { signal }),
    ),
  );
  signal.throwIfAborted();
  const found = answers.flatMap((answer) =>
    answer.status === 'fulfilled' ? (answer.value.response?.docs ?? []) : [],
  );
  const items = mixKinds(fitToSuggest(found), ROW_LENGTH);
  if (items.length > 0) {
    await persistPopularFinds(items);
    return { items, savedAt: null };
  }
  const stored = await loadStored();
  if (stored) return stored;
  const failed = answers.find((answer) => answer.status === 'rejected');
  if (failed) throw failed.reason;
  return { items, savedAt: null };
};

/** The most viewed finds of the week, all kinds mixed. Both entrances share one answer. */
export const usePopularFinds = () => {
  const { t } = useLanguage();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['startFinds', 'popular'],
    queryFn: ({ signal }) => loadPopular(signal),
    // Stored finds are replaced as soon as there is a connection.
    staleTime: ({ state }) => (state.data?.savedAt ? 0 : HOUR_IN_MS),
    refetchOnReconnect: true,
    retry: 0,
  });
  return {
    items: data?.items ?? [],
    savedAt: data?.savedAt ?? null,
    isLoading,
    error: error ? formatArchiveError(error, t) : null,
    refetch,
  };
};

/** Finds that were added on this day of the year, without those that are popular anyway. */
export const useAddedOnThisDay = () => {
  const { t } = useLanguage();
  const popular = usePopularFinds();
  const query = addedOnQuery(new Date());
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['startFinds', 'added', query],
    queryFn: ({ signal }) =>
      searchArchive(query, 1, ['-downloads'], undefined, ADDED_FINDS, { signal }),
    staleTime: HOUR_IN_MS,
    retry: 0,
  });
  const items = useMemo(
    () => mixKinds(fitToSuggest(data?.response?.docs ?? []), ROW_LENGTH, popular.items),
    [data, popular.items],
  );
  return {
    query,
    items,
    // Waits for the other row, so that no find disappears again.
    isLoading: isLoading || popular.isLoading,
    error: error ? formatArchiveError(error, t) : null,
    refetch,
  };
};
