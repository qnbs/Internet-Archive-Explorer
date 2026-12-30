import { useQueries } from '@tanstack/react-query';
import { useAtomValue } from 'jotai';
import { useEffect, useState } from 'react';
import { kindOf } from '@/components/shelf/finds';
import { useLanguage } from '@/hooks/useLanguage';
import { getItemMetadata } from '@/services/archiveService';
import { progressAtom } from '@/store/progress';
import type { ArchiveFile, ArchiveItemSummary, ArchiveMetadata } from '@/types';
import type { Progress } from '@/types/progress';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
import { toArchiveItemSummary } from '@/utils/archiveItemUtils';
import { findPlayableAudioFiles } from '@/utils/audioUtils';
import { findPlayableVideoFiles } from '@/utils/mediaUtils';
import { fileToGoOn, findProgress, isDone } from '@/utils/progress';

const MAX_FINDS = 12;

export interface StartedFind {
  item: ArchiveItemSummary;
  files: ArchiveFile[];
  /** The part to go on with, if there are several. */
  part?: string;
  /** Missing if the part has not been begun, because the one before it was finished. */
  progress?: Progress;
}

/** Its files in their order, with the name for people. */
const partsOf = (item: ArchiveItemSummary, { files }: ArchiveMetadata) =>
  kindOf(item) === 'film'
    ? findPlayableVideoFiles(files, item.identifier)
    : findPlayableAudioFiles(files, item.identifier).map(({ name, title }) => ({
        file: name,
        title: title ?? name.replace(/^.*\//, '').replace(/\.[^.]+$/, ''),
      }));

/** Nothing if everything of the find was heard or seen. */
const toStartedFinds = (list: readonly Progress[], record: ArchiveMetadata): StartedFind[] => {
  const item = toArchiveItemSummary(record);
  const parts = partsOf(item, record);
  const files = parts.map(({ file }) => file);
  const file = fileToGoOn(list, item.identifier, files);
  if (!file) return [];
  const progress = findProgress(list, { identifier: item.identifier, file });
  if (progress && isDone(progress)) return [];
  const part = parts.length > 1 ? parts[files.indexOf(file)].title : undefined;
  return [{ item, files: record.files, part, progress }];
};

const idsOf = (list: readonly Progress[]): string[] => [
  ...new Set(list.map(({ identifier }) => identifier)),
];

/** The last one used first. While the page is open nothing changes its place. */
const useSteadyIds = (list: readonly Progress[]): string[] => {
  const [atFirst] = useState(() => idsOf(list));
  const ids = idsOf(list);
  const added = ids.filter((id) => !atFirst.includes(id));
  return [...added, ...atFirst.filter((id) => ids.includes(id))];
};

/** One find that is out of reach, or not there yet, does not hide the others. */
const stateOf = (hasFinds: boolean, isLoading: boolean, error: string | null) => ({
  isLoading: !hasFinds && isLoading,
  error: hasFinds ? null : error,
  isIncomplete: hasFinds && error !== null,
});

/** What somebody has begun to hear or see. Most of it comes from the device. */
export const useStartedFinds = () => {
  const { t } = useLanguage();
  const list = useAtomValue(progressAtom);
  // Only their records tell that a find has no more parts. Older ones take their places.
  const [finishedCount, setFinishedCount] = useState(0);
  const ids = useSteadyIds(list).slice(0, MAX_FINDS + finishedCount);
  const answers = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['metadata', id],
      queryFn: ({ signal }: { signal: AbortSignal }) => getItemMetadata(id, { signal }),
    })),
  });
  const finds = answers.flatMap(({ data }) => (data ? toStartedFinds(list, data) : []));
  const doneCount = answers.filter(({ data }) => data).length - finds.length;
  useEffect(() => setFinishedCount(doneCount), [doneCount]);
  const error = answers.find((answer) => answer.error)?.error;
  const isLoading = answers.some(({ isPending }) => isPending);
  return {
    finds: finds.slice(0, MAX_FINDS),
    ...stateOf(finds.length > 0, isLoading, error ? formatArchiveError(error, t) : null),
    refetch: () => {
      for (const answer of answers) if (answer.error) void answer.refetch();
    },
  };
};
