import { useQueries } from '@tanstack/react-query';
import { useAtomValue } from 'jotai';
import { useState } from 'react';
import { kindOf } from '@/components/shelf/finds';
import { useLanguage } from '@/hooks/useLanguage';
import { getItemMetadata } from '@/services/archiveService';
import { progressAtom } from '@/store/progress';
import type { ArchiveItemSummary, ArchiveMetadata } from '@/types';
import type { Progress } from '@/types/progress';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
import { findPlayableAudioFiles } from '@/utils/audioUtils';
import { findPlayableVideoFiles } from '@/utils/mediaUtils';
import { fileToGoOn, findProgress } from '@/utils/progress';

const MAX_FINDS = 12;

export interface StartedFind {
  item: ArchiveItemSummary;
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

/** Undefined if everything of the find was heard or seen. */
const toStartedFind = (
  list: readonly Progress[],
  record: ArchiveMetadata,
): StartedFind | undefined => {
  const item: ArchiveItemSummary = record.metadata;
  const parts = partsOf(item, record);
  const files = parts.map(({ file }) => file);
  const file = fileToGoOn(list, item.identifier, files);
  if (!file) return undefined;
  const progress = findProgress(list, { identifier: item.identifier, file });
  return {
    item,
    part: parts.length > 1 ? parts[files.indexOf(file)].title : undefined,
    progress: progress?.isFinished ? undefined : progress,
  };
};

const idsOf = (list: readonly Progress[]): string[] => [
  ...new Set(list.map(({ identifier }) => identifier)),
];

/** The last one used first. While the page is open nothing changes its place. */
const useSteadyIds = (list: readonly Progress[]): string[] => {
  const [atFirst] = useState(() => idsOf(list));
  const ids = idsOf(list);
  const added = ids.filter((id) => !atFirst.includes(id));
  return [...added, ...atFirst.filter((id) => ids.includes(id))].slice(0, MAX_FINDS);
};

/** What somebody has begun to hear or see. Most of it comes from the device. */
export const useStartedFinds = () => {
  const { t } = useLanguage();
  const list = useAtomValue(progressAtom);
  const ids = useSteadyIds(list);
  const answers = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['metadata', id],
      queryFn: ({ signal }: { signal: AbortSignal }) => getItemMetadata(id, { signal }),
    })),
  });
  const finds = answers.flatMap(({ data }) => {
    const find = data && toStartedFind(list, data);
    return find ? [find] : [];
  });
  const error = answers.find((answer) => answer.error)?.error;
  return {
    finds,
    isLoading: finds.length === 0 && answers.some(({ isPending }) => isPending),
    // One find that is out of reach does not spoil the others.
    error: finds.length === 0 && error ? formatArchiveError(error, t) : null,
    refetch: () => {
      for (const answer of answers) if (answer.error) void answer.refetch();
    },
  };
};
