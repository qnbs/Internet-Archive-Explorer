import type React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { useSearchAndGo } from '@/hooks/useSearchAndGo';
import { useAddedOnThisDay } from '@/hooks/useStartFinds';
import { ContentCarousel } from './ContentCarousel';

export const OnThisDay: React.FC = () => {
  const { t, language } = useLanguage();
  const searchAndGo = useSearchAndGo();
  const { query, items, isLoading, error, refetch } = useAddedOnThisDay();
  if (items.length === 0 && !isLoading && !error) return null;

  const date = new Date().toLocaleDateString(language, { day: 'numeric', month: 'long' });
  return (
    <ContentCarousel
      title={t('explorer:onThisDay', { date })}
      note={t('explorer:onThisDayNote')}
      items={items}
      isLoading={isLoading}
      error={error}
      onRetry={() => void refetch()}
      viewMoreAction={() => searchAndGo(query)}
      viewMoreLabel={t('common:viewMore')}
    />
  );
};
