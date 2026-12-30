import { useAtomValue } from 'jotai';
import type React from 'react';
import { lazy, Suspense } from 'react';
import { ContentCarousel } from '@/components/ContentCarousel';
import { COVER_HEIGHT } from '@/components/shelf/FindCard';
import { useLanguage } from '@/hooks/useLanguage';
import { hasProgressAtom } from '@/store/progress';
import { reloadPage } from '@/utils/leavePage';
import { loadPart } from '@/utils/loadPart';
import { logger } from '@/utils/logger';

/** Holds the place of the shelf, or says next to it that its file did not load. */
export const StartedShelfPlace: React.FC<{ hasFailed?: boolean }> = ({ hasFailed = false }) => {
  const { t } = useLanguage();
  return (
    <ContentCarousel
      title={t('explorer:goOn.title')}
      items={[]}
      isLoading={!hasFailed}
      error={hasFailed ? t('common:hubError.description') : null}
      // Only loading the page again helps, because React keeps a failed file as failed.
      onRetry={reloadPage}
      // As high as the finds, so that nothing jumps when they arrive.
      loadingRow={<div className={`box-content pb-[233px] ${COVER_HEIGHT}`} />}
    />
  );
};

const ShelfFailed: React.FC = () => <StartedShelfPlace hasFailed />;

const StartedShelf = lazy(() =>
  loadPart(() => import('./StartedShelf')).catch((error) => {
    logger.error('The shelf did not load', error);
    return { default: ShelfFailed };
  }),
);

/** The shelf with what somebody has begun. Without that its code is not even loaded. */
export const GoOn: React.FC = () =>
  useAtomValue(hasProgressAtom) ? (
    <Suspense fallback={<StartedShelfPlace />}>
      <StartedShelf />
    </Suspense>
  ) : null;
