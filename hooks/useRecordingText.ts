import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useItemMetadata } from '@/hooks/useItemMetadata';
import { loadWebVtt } from '@/hooks/useSubtitles';
import type { PlayableTrack } from '@/types';
import { cuesOf, findRecordingTexts } from '@/utils/recordingText';

const NO_FILES: never[] = [];

/** The text of a recording with its times. Nothing is loaded before somebody opens it. */
export const useRecordingText = (track: Pick<PlayableTrack, 'identifier' | 'fileName'>) => {
  const { identifier, fileName } = track;
  const metadata = useItemMetadata(identifier);
  const files = metadata.data?.files ?? NO_FILES;
  const texts = useMemo(
    () => findRecordingTexts(files, { identifier, fileName }),
    [files, identifier, fileName],
  );
  const [picked, pick] = useState<string>();
  const chosen = texts.find(({ name }) => name === picked) ?? texts[0];
  const text = useQuery({
    queryKey: ['subtitles', identifier, chosen?.name],
    queryFn: ({ signal }) => loadWebVtt(identifier, chosen?.name ?? '', signal),
    enabled: chosen !== undefined,
  });
  const failed = [metadata, text].find(({ isError }) => isError);
  return {
    texts,
    chosen,
    pick,
    cues: useMemo(() => (text.data ? cuesOf(text.data) : undefined), [text.data]),
    hasNone: metadata.isSuccess && !chosen,
    hasFailed: failed !== undefined,
    isRetrying: failed?.isFetching,
    retry: () => void failed?.refetch(),
  };
};
