import type React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import type { ArchiveItemSummary } from '@/types';
import { Spinner } from './Spinner';
import { COVER_HEIGHT, FindCard } from './shelf/FindCard';
import { EmptyState } from './ui/EmptyState';
import { SECONDARY_ACTION } from './ui/formStyles';

interface ResultsGridProps {
  /** Accessible name for the live region (WCAG 2.2 async search results) */
  ariaLabel: string;
  results: ArchiveItemSummary[];
  isLoading: boolean;
  isLoadingMore: boolean;
  error: string | null;
  hasMore: boolean;
  totalResults: number;
  lastElementRef?: (node: HTMLElement | null) => void;
  onRetry?: () => void;
  /** The next step when nothing was found. */
  emptyAction?: React.ReactNode;
}

// Without a gap between the columns, the shelf edges of a row join to one board.
const GRID =
  'grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-y-7 md:grid-cols-[repeat(auto-fill,minmax(180px,1fr))]';

const LoadingGrid: React.FC = () => (
  <div className={GRID} aria-hidden="true">
    {Array.from({ length: 12 }, (_, index) => (
      <div key={index}>
        <div className={`mx-2 rounded-t bg-line ${COVER_HEIGHT}`} />
        <div className="h-[112px] border-t-[3px] border-board" />
      </div>
    ))}
  </div>
);

const FoundItems: React.FC<
  Pick<ResultsGridProps, 'results' | 'lastElementRef' | 'isLoadingMore'>
> = ({ results, lastElementRef, isLoadingMore }) => {
  return (
    <>
      <ul className={GRID}>
        {results.map((item, index) => (
          <li
            key={item.identifier}
            className="min-w-0"
            ref={index === results.length - 1 ? lastElementRef : null}
          >
            <FindCard item={item} isInGrid />
          </li>
        ))}
      </ul>
      {isLoadingMore && (
        <div className="mt-10 flex justify-center">
          <Spinner />
        </div>
      )}
    </>
  );
};

export const ResultsGrid: React.FC<ResultsGridProps> = ({
  ariaLabel,
  isLoading,
  error,
  onRetry,
  emptyAction,
  ...found
}) => {
  const { t, language } = useLanguage();

  const renderBody = () => {
    if (isLoading) return <LoadingGrid />;
    if (error) {
      return (
        <EmptyState isError title={t('common:loadFailed')} text={error}>
          {onRetry && (
            <button type="button" onClick={onRetry} className={SECONDARY_ACTION}>
              {t('common:retry')}
            </button>
          )}
        </EmptyState>
      );
    }
    if (found.results.length === 0) {
      return (
        <EmptyState title={t('common:noResultsFound')} text={t('common:noResultsMessage')}>
          {emptyAction}
        </EmptyState>
      );
    }
    return <FoundItems {...found} />;
  };

  return (
    <section aria-label={ariaLabel} aria-busy={isLoading || found.isLoadingMore}>
      <p role="status" className={found.results.length > 0 ? 'mb-4 text-soft' : 'sr-only'}>
        {!isLoading &&
          !error &&
          t('common:itemsFound', {
            count: found.totalResults,
            formattedCount: found.totalResults.toLocaleString(language),
          })}
      </p>
      {renderBody()}
    </section>
  );
};
