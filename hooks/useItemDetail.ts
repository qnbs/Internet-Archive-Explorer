import { useQuery } from '@tanstack/react-query';
import { useAtomValue } from 'jotai';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { getItemMetadata, getItemPlainText } from '@/services/archiveService';
import { autoplayMediaAtom, defaultDetailTabAllAtom, enableAiFeaturesAtom } from '@/store/settings';
import type { ArchiveItemSummary } from '@/types';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
import { logger } from '@/utils/logger';
import { findPlayableFile } from '@/utils/mediaUtils';

export type ItemDetailTab = 'description' | 'ai' | 'files' | 'related';

export const useItemDetail = (item: ArchiveItemSummary) => {
  const { t } = useLanguage();
  const defaultTab = useAtomValue(defaultDetailTabAllAtom);
  const enableAiFeatures = useAtomValue(enableAiFeaturesAtom);
  const autoplayMedia = useAtomValue(autoplayMediaAtom);

  const [activeTab, setActiveTab] = useState<ItemDetailTab>(
    item.mediatype === 'texts' && enableAiFeatures
      ? defaultTab === 'files' || defaultTab === 'related'
        ? 'description'
        : defaultTab
      : 'description',
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const mediaRef = useRef<HTMLMediaElement>(null);

  // Metadata query
  const {
    data: metadata,
    isLoading,
    isFetching,
    error: metaError,
    refetch: fetchMetadata,
  } = useQuery({
    queryKey: ['metadata', item.identifier],
    queryFn: ({ signal }) => getItemMetadata(item.identifier, { signal }),
  });

  // Plain text query — lazy: only fetched when AI tab is active on a text item
  const {
    data: plainText,
    isLoading: isLoadingText,
    error: textQueryError,
  } = useQuery({
    queryKey: ['plaintext', item.identifier],
    queryFn: ({ signal }) => getItemPlainText(item.identifier, { signal }),
    enabled: activeTab === 'ai' && item.mediatype === 'texts',
  });

  const playableMedia = useMemo(() => {
    if (!metadata || (item.mediatype !== 'audio' && item.mediatype !== 'movies')) return null;
    const type = item.mediatype === 'movies' ? ('video' as const) : ('audio' as const);
    const url = findPlayableFile(metadata.files ?? [], item.identifier, type);
    return url ? { url, type } : null;
  }, [metadata, item.mediatype, item.identifier]);

  const handlePlayPause = useCallback(() => {
    if (mediaRef.current) {
      if (isPlaying) {
        mediaRef.current.pause();
      } else {
        mediaRef.current.play().catch((e) => logger.error('Media play failed:', e));
      }
    }
  }, [isPlaying]);

  // Starts each file once. Otherwise a pause would start it again.
  const startedUrl = useRef<string | null>(null);
  const mediaEventListeners = {
    onPlay: () => {
      startedUrl.current = playableMedia?.url ?? null;
      setIsPlaying(true);
    },
    onPause: () => setIsPlaying(false),
    onEnded: () => setIsPlaying(false),
  };

  useEffect(() => {
    const url = playableMedia?.url;
    if (!autoplayMedia || !url || startedUrl.current === url) return;
    const timer = setTimeout(() => {
      // Someone was faster and may have paused it already.
      if (startedUrl.current === url) return;
      startedUrl.current = url;
      mediaRef.current?.play().catch((e) => logger.error('Autoplay failed:', e));
    }, 100);
    return () => clearTimeout(timer);
  }, [playableMedia?.url, autoplayMedia]);

  const error = metaError ? formatArchiveError(metaError, t) : null;

  const textError = textQueryError ? formatArchiveError(textQueryError, t) : null;

  return {
    item,
    metadata: metadata ?? null,
    isLoading,
    isFetching,
    error,
    activeTab,
    setActiveTab,
    plainText: plainText ?? null,
    isLoadingText,
    textError,
    isPlaying,
    playableMedia,
    mediaRef,
    handlePlayPause,
    mediaEventListeners,
    fetchMetadata,
  };
};

export type ItemDetailContextType = ReturnType<typeof useItemDetail>;
