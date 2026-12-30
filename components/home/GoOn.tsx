import { useAtomValue } from 'jotai';
import type React from 'react';
import { lazy, Suspense } from 'react';
import { ContentCarousel } from '@/components/ContentCarousel';
import { COVER_HEIGHT } from '@/components/shelf/FindCard';
import { useLanguage } from '@/hooks/useLanguage';
import { hasProgressAtom } from '@/store/progress';
import { loadPart } from '@/utils/loadPart';

const StartedShelf = lazy(() => loadPart(() => import('./StartedShelf')));

/** As high as the finds, so that nothing jumps when they arrive. */
export const StartedShelfPlace: React.FC = () => {
  const { t } = useLanguage();
  return (
    <ContentCarousel
      title={t('explorer:goOn.title')}
      items={[]}
      isLoading
      error={null}
      loadingRow={<div className={`box-content pb-[233px] ${COVER_HEIGHT}`} />}
    />
  );
};

/** The shelf with what somebody has begun. Without that its code is not even loaded. */
export const GoOn: React.FC = () =>
  useAtomValue(hasProgressAtom) ? (
    <Suspense fallback={<StartedShelfPlace />}>
      <StartedShelf />
    </Suspense>
  ) : null;
