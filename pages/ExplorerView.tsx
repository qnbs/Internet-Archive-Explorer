import { useAtomValue, useSetAtom } from 'jotai';
import React, { lazy, Suspense } from 'react';
import { DailyInsight } from '@/components/home/DailyInsight';
import { DailyTrail } from '@/components/home/DailyTrail';
import { HomeWall } from '@/components/home/HomeWall';
import { PopularFinds } from '@/components/home/PopularFinds';
import { OnThisDay } from '@/components/OnThisDay';
import { ResultsGrid } from '@/components/ResultsGrid';
import { ResultsHeader } from '@/components/search/ResultsHeader';
import { PublicDomainDay } from '@/components/shelf/PublicDomainDay';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useExplorerSearch } from '@/hooks/useExplorerSearch';
import { useLanguage } from '@/hooks/useLanguage';
import { usePopularFinds } from '@/hooks/useStartFinds';
import { hasProgressAtom } from '@/store/progress';
import {
  activeFilterCountAtom,
  clearFiltersAtom,
  hasActiveSearchAtom,
  isBrowsingAllAtom,
} from '@/store/search';
import { showExplorerHubAtom } from '@/store/settings';
import { focusMainContent } from '@/utils/focus';
import { loadPart } from '@/utils/loadPart';

const StartedShelf = lazy(() => loadPart(() => import('@/components/home/StartedShelf')));

const HomeHub: React.FC = () => {
  const { items } = usePopularFinds();
  const hasStarted = useAtomValue(hasProgressAtom);
  return (
    <div className="space-y-6 md:space-y-10">
      <HomeWall />
      {/* Most visitors have nothing to go on with and do not load it. */}
      {hasStarted && (
        <Suspense fallback={null}>
          <StartedShelf />
        </Suspense>
      )}
      <PublicDomainDay place="start" />
      <PopularFinds />
      <DailyTrail />
      <OnThisDay />
      <DailyInsight items={items} />
    </div>
  );
};

const SearchResults: React.FC = () => {
  const { t } = useLanguage();
  const filterCount = useAtomValue(activeFilterCountAtom);
  const clearFilters = useSetAtom(clearFiltersAtom);
  const { handleRetry, ...search } = useExplorerSearch();
  return (
    <div className="space-y-4">
      <ResultsHeader />
      <ResultsGrid
        ariaLabel={t('common:searchResultsRegion')}
        {...search}
        onRetry={handleRetry}
        emptyAction={
          filterCount > 0 && (
            <button
              type="button"
              onClick={() => {
                focusMainContent();
                clearFilters();
              }}
              className={SECONDARY_ACTION}
            >
              {t('searchPopover:clear')}
            </button>
          )
        }
      />
    </div>
  );
};

const ExplorerView: React.FC = () => {
  const showHub = useAtomValue(showExplorerHubAtom);
  const hasActiveSearch = useAtomValue(hasActiveSearchAtom);
  const isBrowsingAll = useAtomValue(isBrowsingAllAtom);
  return showHub && !hasActiveSearch && !isBrowsingAll ? <HomeHub /> : <SearchResults />;
};

export default ExplorerView;
