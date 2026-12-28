import type React from 'react';
import { ContentCarousel } from '@/components/ContentCarousel';
import { CacheAgeIndicator } from '@/components/ui/CacheAgeIndicator';
import { useLanguage } from '@/hooks/useLanguage';
import { usePopularFinds } from '@/hooks/useStartFinds';

export const PopularFinds: React.FC = () => {
  const { t } = useLanguage();
  const { items, isLoading, error, savedAt, refetch } = usePopularFinds();
  return (
    <ContentCarousel
      title={t('explorer:trending')}
      note={t('explorer:trendingNote')}
      items={items}
      isLoading={isLoading}
      error={error}
      onRetry={() => void refetch()}
      headerAddon={savedAt ? <CacheAgeIndicator cacheTimeMs={savedAt} /> : undefined}
    />
  );
};
