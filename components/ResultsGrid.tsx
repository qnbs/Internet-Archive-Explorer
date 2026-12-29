import type React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import type { ArchiveItemSummary } from '@/types';
import { Spinner } from './Spinner';
import { COVER_HEIGHT, FindCard } from './shelf/FindCard';
import { EmptyState } from './ui/EmptyState';
import { LoadFailed } from './ui/LoadFailed';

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
  'grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-y-7 md:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] compact:grid-cols-[repeat(auto-fill,minmax(112px,1fr))] compact:gap-y-4 compact:md:grid-cols-[repeat(auto-fill,minmax(140px,1fr))]';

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

const Body: React.FC<Omit<ResultsGridProps, 'ariaLabel'>> = ({
  isLoading,
  error,
  emptyAction,
  lastElementRef,
  ...found
}) => {
  const { t } = useLanguage();
  if (isLoading) return <LoadingGrid />;
  if (found.results.length > 0) {
    // Without the reference to the last element the list does not go on by itself.
    return <FoundItems {...found} lastElementRef={error ? undefined : lastElementRef} />;
  }
  if (error) return null;
  return (
    <EmptyState title={t('common:noResultsFound')} text={t('common:noResultsMessage')}>
      {emptyAction}
    </EmptyState>
  );
};

export const ResultsGrid: React.FC<ResultsGridProps> = ({ ariaLabel, onRetry, ...list }) => {
  const { t, language } = useLanguage();
  const { results, totalResults, isLoading, isLoadingMore, error } = list;
  const hasResults = results.length > 0;
  const isCountKnown = !isLoading && (hasResults || !error);

  return (
    <section aria-label={ariaLabel} aria-busy={isLoading || isLoadingMore}>
      <p role="status" className={hasResults ? 'mb-4 text-soft' : 'sr-only'}>
        {isCountKnown &&
          t('common:itemsFound', {
            count: totalResults,
            formattedCount: totalResults.toLocaleString(language),
          })}
      </p>
      <Body {...list} />
      {error && !isLoading && (
        <LoadFailed message={error} isRetrying={isLoadingMore} onRetry={onRetry} />
      )}
    </section>
  );
};
