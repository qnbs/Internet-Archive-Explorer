import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useItemMetadata } from '@/hooks/useItemMetadata';
import { loadWebVtt } from '@/hooks/useSubtitles';
import type { PlayableTrack } from '@/types';
import { cuesOf, findRecordingTexts } from '@/utils/recordingText';
import type { SubtitleFile } from '@/utils/subtitles';

const NO_FILES: never[] = [];

/** The lines of one of these texts. It is loaded as soon as something shows it. */
export const useTimedText = (identifier: string, texts: readonly SubtitleFile[]) => {
  const [picked, pick] = useState<string>();
  const chosen = texts.find(({ name }) => name === picked) ?? texts[0];
  const { data, isError, isFetching, refetch } = useQuery({
    queryKey: ['subtitles', identifier, chosen?.name],
    queryFn: ({ signal }) => loadWebVtt(identifier, chosen?.name ?? '', signal),
    enabled: chosen !== undefined,
  });
  const cues = useMemo(() => (data ? cuesOf(data) : undefined), [data]);
  return {
    texts,
    chosen,
    pick,
    cues,
    // A file can have times and no words.
    hasNone: !chosen || cues?.length === 0,
    hasFailed: isError,
    isRetrying: isFetching,
    retry: () => void refetch(),
  };
};

/** The text of a recording. Which files the find has is only asked once somebody opens it. */
export const useRecordingText = (track: Pick<PlayableTrack, 'identifier' | 'fileName'>) => {
  const { identifier, fileName } = track;
  const metadata = useItemMetadata(identifier);
  const files = metadata.data?.files ?? NO_FILES;
  const texts = useMemo(
    () => findRecordingTexts(files, { identifier, fileName }),
    [files, identifier, fileName],
  );
  const text = useTimedText(identifier, texts);
  if (metadata.isSuccess) return text;
  return {
    ...text,
    hasNone: false,
    hasFailed: metadata.isError,
    isRetrying: metadata.isFetching,
    retry: () => void metadata.refetch(),
  };
};
