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
/** Enough for a whole row if only two kinds have finds, also after leaving out the popular ones. */
const ADDED_PER_SOURCE = 14;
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

/**
 * Asks each source on its own. In one search for all of them, sorted by views, the kind with the
 * most views would leave no room for the others.
 */
const askEach = async (
  queries: readonly string[],
  sort: string,
  rows: number,
  signal: AbortSignal,
) => {
  const answers = await Promise.allSettled(
    queries.map((query) => searchArchive(query, 1, [sort], undefined, rows, { signal })),
  );
  signal.throwIfAborted();
  const found = answers.flatMap((answer) =>
    answer.status === 'fulfilled' ? (answer.value.response?.docs ?? []) : [],
  );
  // One source that is missing is no reason for a message.
  const failures = answers.filter((answer) => answer.status === 'rejected');
  return {
    items: fitToSuggest(found),
    failed: failures.length === answers.length ? failures[0] : undefined,
  };
};

const loadPopular = async (signal: AbortSignal): Promise<PopularFinds> => {
  const { items: found, failed } = await askEach(START_SOURCES, '-week', FINDS_PER_SOURCE, signal);
  const items = mixKinds(found, ROW_LENGTH);
  if (items.length > 0) {
    await persistPopularFinds(items);
    return { items, savedAt: null };
  }
  const stored = await loadStored();
  if (stored) return stored;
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

const loadAdded = async (today: Date, signal: AbortSignal) => {
  const queries = START_SOURCES.map((source) => addedOnQuery(today, [source]));
  const { items, failed } = await askEach(queries, '-downloads', ADDED_PER_SOURCE, signal);
  if (failed) throw failed.reason;
  return items;
};

/**
 * Finds that were added on this day of the year, without those that are popular anyway. Asks the
 * archive only when `isWanted`.
 */
export const useAddedOnThisDay = (isWanted: boolean) => {
  const { t } = useLanguage();
  const popular = usePopularFinds();
  const today = new Date();
  const query = addedOnQuery(today);
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['startFinds', 'added', query],
    enabled: isWanted,
    queryFn: ({ signal }) => loadAdded(today, signal),
    staleTime: HOUR_IN_MS,
    retry: 0,
  });
  const items = useMemo(
    () => mixKinds(data ?? [], ROW_LENGTH, popular.items),
    [data, popular.items],
  );
  return {
    query,
    items,
    // Waits for the other row, so that no find disappears again.
    isLoading: isPending || popular.isLoading,
    error: error ? formatArchiveError(error, t) : null,
    refetch,
  };
};
