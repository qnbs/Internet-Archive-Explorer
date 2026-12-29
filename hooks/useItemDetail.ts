import { useQueryClient } from '@tanstack/react-query';
import { useAtomValue } from 'jotai';
import { useCallback, useState } from 'react';
import { useDetailPlayback } from '@/hooks/useDetailPlayback';
import { useItemMetadata } from '@/hooks/useItemMetadata';
import { useLanguage } from '@/hooks/useLanguage';
import { usePlainText } from '@/hooks/usePlainText';
import { getItemMetadata } from '@/services/archiveService';
import { defaultAiTabAtom, defaultDetailTabAllAtom, enableAiFeaturesAtom } from '@/store/settings';
import type { ArchiveItemSummary } from '@/types';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
import { isItemRestricted } from '@/utils/bookLending';
import { logger } from '@/utils/logger';

export type ItemDetailTab = 'parts' | 'description' | 'ai' | 'files' | 'related';

const resolveInitialTab = (
  mediatype: ArchiveItemSummary['mediatype'],
  enableAiFeatures: boolean,
  defaultAiTab: ItemDetailTab,
  defaultTab: ItemDetailTab,
  hasParts: boolean,
): ItemDetailTab => {
  if (mediatype === 'texts' && enableAiFeatures && defaultAiTab === 'ai') return 'ai';
  // An old backup may hold any value.
  if (defaultTab === 'files' || defaultTab === 'related') return defaultTab;
  return hasParts ? 'parts' : 'description';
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

/** The tab that was chosen by hand, or the one that suits the find and the settings. */
const useActiveTab = (mediatype: ArchiveItemSummary['mediatype'], hasParts: boolean) => {
  const defaultTab = useAtomValue(defaultDetailTabAllAtom);
  const defaultAiTab = useAtomValue(defaultAiTabAtom);
  const enableAiFeatures = useAtomValue(enableAiFeaturesAtom);
  const [chosenTab, setActiveTab] = useState<ItemDetailTab | null>(null);
  const isChosenTabThere = chosenTab !== null && (chosenTab !== 'parts' || hasParts);
  const activeTab = isChosenTabThere
    ? chosenTab
    : resolveInitialTab(mediatype, enableAiFeatures, defaultAiTab, defaultTab, hasParts);
  return { activeTab, setActiveTab };
};

export const useItemDetail = (item: ArchiveItemSummary) => {
  const { t } = useLanguage();

  const {
    data: metadata,
    isLoading,
    isFetching,
    error: metaError,
    refetch: refetchMetadata,
  } = useItemMetadata(item.identifier);

  const playback = useDetailPlayback(item, metadata);
  const { activeTab, setActiveTab } = useActiveTab(item.mediatype, playback.film.parts.length > 1);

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
  } = usePlainText(
    item.identifier,
    activeTab === 'ai' && item.mediatype === 'texts' && Boolean(metadata) && !isRestricted,
  );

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
