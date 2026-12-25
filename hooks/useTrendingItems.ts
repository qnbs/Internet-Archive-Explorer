import { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { searchArchive } from '@/services/archiveService';
import type { ArchiveItemSummary } from '@/types';
import { loadExploreTrending, persistExploreTrending } from '@/utils/offlineHubCache';

const TRENDING_COUNT = 15;

/** The most viewed finds of the week. Falls back to the last stored list without a connection. */
export const useTrendingItems = () => {
  const { t } = useLanguage();
  const online = useOnlineStatus();
  const [items, setItems] = useState<ArchiveItemSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const fetchItems = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setSavedAt(null);
    try {
      const data = await searchArchive('', 1, ['-week']);
      const trending = data.response?.docs.slice(0, TRENDING_COUNT) ?? [];
      setItems(trending);
      await persistExploreTrending(trending);
    } catch {
      const cached = await loadExploreTrending();
      const hasCache = !!cached?.items?.length;
      if (hasCache) {
        setItems(cached.items);
        setSavedAt(cached.savedAt);
      }
      setError(hasCache && !online ? null : t('common:error'));
    } finally {
      setIsLoading(false);
    }
  }, [t, online]);

  useEffect(() => {
    void fetchItems();
  }, [fetchItems]);

  return { items, isLoading, error, savedAt, fetchItems };
};
