import { useAtomValue } from 'jotai';
import React from 'react';
import { CacheAgeIndicator } from '@/components/ui/CacheAgeIndicator';
import { useLanguage } from '@/hooks/useLanguage';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { activeViewAtom } from '@/store';
import { lastCacheAgeAtom } from '@/store/cacheAge';
import type { View } from '@/types';

function offlineMessageKey(view: View): 'library' | 'trendingHub' | 'mediaHub' | 'generic' {
  if (view === 'library') return 'library';
  if (view === 'explore' || view === 'forYou') return 'trendingHub';
  if (view === 'movies' || view === 'audio' || view === 'image' || view === 'recroom') {
    return 'mediaHub';
  }
  return 'generic';
}

/**
 * Non-blocking offline notice for the active hub (WCAG: `role="status"`, polite live region).
 */
export const OfflineHubBanner: React.FC = () => {
  const online = useOnlineStatus();
  const activeView = useAtomValue(activeViewAtom);
  const swCacheTime = useAtomValue(lastCacheAgeAtom);
  const { t } = useLanguage();

  if (online) {
    return null;
  }

  const key = offlineMessageKey(activeView);

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-4 rounded-md border-l-[6px] border-stripe bg-raised px-4 py-3 text-ink"
    >
      <p className="max-w-[66ch]">{t(`pwa:offline.${key}`)}</p>
      {swCacheTime ? (
        <p className="mt-1">
          <CacheAgeIndicator cacheTimeMs={swCacheTime} />
        </p>
      ) : null}
    </div>
  );
};
