import type React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { useSearchAndGo } from '@/hooks/useSearchAndGo';
import { useAddedOnThisDay } from '@/hooks/useStartFinds';
import { ContentCarousel } from './ContentCarousel';
import { useIsNear } from './ui/WhenNear';

export const OnThisDay: React.FC = () => {
  const { t, language } = useLanguage();
  const searchAndGo = useSearchAndGo();
  const { ref, isNear } = useIsNear();
  const { query, items, isLoading, error, refetch } = useAddedOnThisDay(isNear);
  const isEmpty = items.length === 0 && !isLoading && !error;

  const date = new Date().toLocaleDateString(language, { day: 'numeric', month: 'long' });
  return (
    // It stays when there is nothing to show, because that can change.
    <div ref={ref} className="empty:!mt-0">
      {!isEmpty && (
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
      )}
    </div>
  );
};
