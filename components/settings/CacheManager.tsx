import { useAtomValue } from 'jotai';
import type React from 'react';
import { useCallback, useEffect, useState } from 'react';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import { type CacheStats, clearAllCaches, getCacheStats } from '@/services/cacheService';
import { lastCacheAgeAtom } from '@/store/cacheAge';
import { SettingRow } from './SettingRow';

export const CacheManager: React.FC = () => {
  const { t } = useLanguage();
  const { addToast } = useToast();
  const lastCacheTime = useAtomValue(lastCacheAgeAtom);
  const [stats, setStats] = useState<CacheStats>({
    metadataCount: 0,
    searchCount: 0,
    hubTrendingCount: 0,
  });
  const [isClearing, setIsClearing] = useState(false);

  const refreshStats = useCallback(async () => {
    try {
      setStats(await getCacheStats());
    } catch {
      // ignore — IndexedDB may be unavailable in private mode
    }
  }, []);

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  const handleClear = async () => {
    setIsClearing(true);
    try {
      await clearAllCaches();
      await refreshStats();
      addToast(t('settings:data.cacheCleared'), 'success');
    } catch {
      addToast(t('settings:data.cacheClearError'), 'error');
    } finally {
      setIsClearing(false);
    }
  };

  const hasCache =
    stats.metadataCount > 0 ||
    stats.searchCount > 0 ||
    stats.hubTrendingCount > 0 ||
    lastCacheTime != null;

  return (
    <SettingRow id="cache">
      {() => (
        <div className="space-y-3">
          <ul className="text-sm text-ink">
            <li>{t('settings:data.cacheMetadataCount', { count: stats.metadataCount })}</li>
            <li>{t('settings:data.cacheSearchCount', { count: stats.searchCount })}</li>
            <li>{t('settings:data.cacheHubTrendingCount', { count: stats.hubTrendingCount })}</li>
          </ul>
          <button
            type="button"
            onClick={() => void handleClear()}
            disabled={!hasCache || isClearing}
            className={SECONDARY_ACTION}
          >
            {isClearing ? t('common:loading') : t('settings:data.clearCacheButton')}
          </button>
        </div>
      )}
    </SettingRow>
  );
};
