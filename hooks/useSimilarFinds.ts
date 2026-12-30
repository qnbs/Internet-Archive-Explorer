import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { searchArchive } from '@/services/archiveService';
import type { ArchiveItemSummary, ArchiveMetadata } from '@/types';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
import {
  MOST_SIMILAR,
  similarBy,
  similarByTopic,
  similarQueries,
  tiesOf,
} from '@/utils/similarFinds';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Many share one key word. Only a longer list has those that share several. */
const ROWS = 100;
/** With fewer finds the collection helps out. */
const ENOUGH = 6;
const NO_FINDS: ArchiveItemSummary[] = [];
const FIELDS = [
  'identifier',
  'title',
  'creator',
  'language',
  'publicdate',
  'year',
  'date',
  'mediatype',
  'collection',
  'subject',
  'access-restricted-item',
  'downloads',
  'emulator',
];

const useFinds = (query: string) => {
  const { t } = useLanguage();
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['similarFinds', query],
    queryFn: async ({ signal }) =>
      (await searchArchive(query, 1, ['-downloads'], FIELDS, ROWS, { signal })).response.docs,
    enabled: query !== '',
    staleTime: DAY_MS,
    gcTime: DAY_MS,
  });
  return {
    found: data ?? NO_FINDS,
    isLoading: isLoading || (isFetching && !data),
    error: error && !data ? formatArchiveError(error, t) : null,
    retry: () => void refetch(),
  };
};

/** Finds that go with this one, in rows that say why. */
export const useSimilarFinds = ({ metadata }: ArchiveMetadata) => {
  const queries = useMemo(() => similarQueries(metadata), [metadata]);
  const byCreator = useFinds(queries.creator);
  const byTopic = useFinds(queries.topic);

  const creatorFinds = useMemo(
    () => similarBy(metadata, byCreator.found),
    [metadata, byCreator.found],
  );
  const topic = useMemo(() => {
    const shown = new Set(creatorFinds.map(({ identifier }) => identifier));
    const others = byTopic.found.filter(({ identifier }) => !shown.has(identifier));
    return similarByTopic(metadata, others);
  }, [metadata, byTopic.found, creatorFinds]);

  const shown = [...creatorFinds, ...topic.finds];
  const isSearching = byCreator.isLoading || byTopic.isLoading;
  const needsCollection = !isSearching && shown.length < ENOUGH;
  const byCollection = useFinds(needsCollection ? queries.collection : '');
  const isShown = ({ identifier }: ArchiveItemSummary) =>
    shown.some((find) => find.identifier === identifier);

  return {
    creators: tiesOf(metadata).creators,
    creator: { ...byCreator, finds: creatorFinds },
    topic: { ...byTopic, ...topic },
    collection: {
      ...byCollection,
      finds: similarBy(
        metadata,
        byCollection.found.filter((find) => !isShown(find)),
      ).slice(0, MOST_SIMILAR),
    },
  };
};
