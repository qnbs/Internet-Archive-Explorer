import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAtomValue } from 'jotai';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useItemMetadata } from '@/hooks/useItemMetadata';
import { useLanguage } from '@/hooks/useLanguage';
import { getItemMetadata, getItemPlainText } from '@/services/archiveService';
import {
  autoplayMediaAtom,
  defaultAiTabAtom,
  defaultDetailTabAllAtom,
  enableAiFeaturesAtom,
} from '@/store/settings';
import type { ArchiveItemSummary } from '@/types';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
import { isItemRestricted } from '@/utils/bookLending';
import { logger } from '@/utils/logger';
import { findPlayableFile } from '@/utils/mediaUtils';

export type ItemDetailTab = 'description' | 'ai' | 'files' | 'related';

const resolveInitialTab = (
  mediatype: ArchiveItemSummary['mediatype'],
  enableAiFeatures: boolean,
  defaultAiTab: ItemDetailTab,
  defaultTab: ItemDetailTab,
): ItemDetailTab => {
  if (mediatype === 'texts' && enableAiFeatures && defaultAiTab === 'ai') return 'ai';
  // An old backup may hold any value.
  return defaultTab === 'files' || defaultTab === 'related' ? defaultTab : 'description';
};

const resolvePlayableMedia = (
  item: ArchiveItemSummary,
  metadata: Awaited<ReturnType<typeof getItemMetadata>> | undefined,
): { url: string; type: 'audio' | 'video' } | null => {
  if (!metadata) return null;
  if (item.mediatype !== 'audio' && item.mediatype !== 'movies') return null;
  const type = item.mediatype === 'movies' ? 'video' : 'audio';
  const url = findPlayableFile(metadata.files ?? [], item.identifier, type);
  return url ? { url, type } : null;
};

const useAutoplayMedia = (
  url: string | undefined,
  autoplayMedia: boolean,
  startedUrl: { current: string | null },
  mediaRef: { current: HTMLMediaElement | null },
) => {
  useEffect(() => {
    if (!autoplayMedia || !url) return;
    if (startedUrl.current === url) return;
    const timer = setTimeout(() => {
      if (startedUrl.current === url) return;
      startedUrl.current = url;
      mediaRef.current?.play().catch((e) => logger.error('Autoplay failed:', e));
    }, 100);
    return () => clearTimeout(timer);
  }, [url, autoplayMedia, startedUrl, mediaRef]);
};

const useDetailMediaPlayback = (
  item: ArchiveItemSummary,
  metadata: Awaited<ReturnType<typeof getItemMetadata>> | undefined,
  autoplayMedia: boolean,
) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const mediaRef = useRef<HTMLMediaElement>(null);
  const startedUrl = useRef<string | null>(null);

  const playableMedia = useMemo(() => resolvePlayableMedia(item, metadata), [metadata, item]);

  const handlePlayPause = useCallback(() => {
    const element = mediaRef.current;
    if (!element) return;
    if (isPlaying) {
      element.pause();
    } else {
      element.play().catch((e) => logger.error('Media play failed:', e));
    }
  }, [isPlaying]);

  const mediaEventListeners = {
    onPlay: () => {
      startedUrl.current = playableMedia?.url ?? null;
      setIsPlaying(true);
    },
    onPause: () => setIsPlaying(false),
    onEnded: () => setIsPlaying(false),
  };

  useAutoplayMedia(playableMedia?.url, autoplayMedia, startedUrl, mediaRef);

  return { isPlaying, playableMedia, mediaRef, handlePlayPause, mediaEventListeners };
};

const useMetadataRefresh = (identifier: string, refetchMetadata: () => Promise<unknown>) => {
  const queryClient = useQueryClient();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorState, setErrorState] = useState<{ id: string; error: unknown }>({
    id: identifier,
    error: null,
  });

  const refreshMetadata = useCallback(async () => {
    setIsRefreshing(true);
    setErrorState({ id: identifier, error: null });
    try {
      const fresh = await getItemMetadata(identifier, { forceRefresh: true });
      queryClient.setQueryData(['metadata', identifier], fresh);
    } catch (err) {
      logger.error('Metadata refresh failed:', err);
      setErrorState({ id: identifier, error: err });
    } finally {
      setIsRefreshing(false);
    }
  }, [identifier, queryClient]);

  const refreshError = errorState.id === identifier ? errorState.error : null;

  const fetchMetadata = useCallback(() => {
    setErrorState({ id: identifier, error: null });
    return refreshError ? refreshMetadata() : refetchMetadata();
  }, [identifier, refreshError, refreshMetadata, refetchMetadata]);

  return { isRefreshing, refreshError, refreshMetadata, fetchMetadata };
};

export const useItemDetail = (item: ArchiveItemSummary) => {
  const { t } = useLanguage();
  const defaultTab = useAtomValue(defaultDetailTabAllAtom);
  const defaultAiTab = useAtomValue(defaultAiTabAtom);
  const enableAiFeatures = useAtomValue(enableAiFeaturesAtom);
  const autoplayMedia = useAtomValue(autoplayMediaAtom);
  const [activeTab, setActiveTab] = useState<ItemDetailTab>(() =>
    resolveInitialTab(item.mediatype, enableAiFeatures, defaultAiTab, defaultTab),
  );

  const {
    data: metadata,
    isLoading,
    isFetching,
    error: metaError,
    refetch: refetchMetadata,
  } = useItemMetadata(item.identifier);

  const isRestricted = isItemRestricted(item, metadata ?? null);
  const { isRefreshing, refreshError, refreshMetadata, fetchMetadata } = useMetadataRefresh(
    item.identifier,
    refetchMetadata,
  );

  // Plain text query — lazy: only fetched after metadata confirms the text is not restricted
  const {
    data: plainText,
    isLoading: isLoadingText,
    isFetching: isFetchingText,
    error: textQueryError,
    refetch: refetchText,
  } = useQuery({
    queryKey: ['plaintext', item.identifier],
    queryFn: ({ signal }) => getItemPlainText(item.identifier, { signal }),
    enabled: activeTab === 'ai' && item.mediatype === 'texts' && Boolean(metadata) && !isRestricted,
  });

  const playback = useDetailMediaPlayback(item, metadata, autoplayMedia);
  const combinedMetaError = refreshError ?? metaError;
  const error = combinedMetaError ? formatArchiveError(combinedMetaError, t) : null;
  const textError = textQueryError ? formatArchiveError(textQueryError, t) : null;

  return {
    item,
    metadata: metadata ?? null,
    isRestricted,
    isLoading,
    isFetching: isFetching || isRefreshing,
    error,
    activeTab,
    setActiveTab,
    plainText: isRestricted ? null : (plainText ?? null),
    isLoadingText: isRestricted ? false : isLoadingText,
    textError: isRestricted ? null : textError,
    isFetchingText,
    refetchText,
    ...playback,
    fetchMetadata,
    refreshMetadata,
  };
};

export type ItemDetailContextType = ReturnType<typeof useItemDetail>;
