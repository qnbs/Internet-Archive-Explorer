import { useAtomValue, useSetAtom } from 'jotai';
import React from 'react';
import { DailyInsight } from '@/components/home/DailyInsight';
import { HomeWall } from '@/components/home/HomeWall';
import { PopularFinds } from '@/components/home/PopularFinds';
import { OnThisDay } from '@/components/OnThisDay';
import { ResultsGrid } from '@/components/ResultsGrid';
import { ResultsHeader } from '@/components/search/ResultsHeader';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useExplorerSearch } from '@/hooks/useExplorerSearch';
import { useLanguage } from '@/hooks/useLanguage';
import { useSearchUrlSync } from '@/hooks/useSearchUrlSync';
import { usePopularFinds } from '@/hooks/useStartFinds';
import {
  activeFilterCountAtom,
  clearFiltersAtom,
  hasActiveSearchAtom,
  isBrowsingAllAtom,
} from '@/store/search';
import { showExplorerHubAtom } from '@/store/settings';
import { focusMainContent } from '@/utils/focus';

const HomeHub: React.FC = () => {
  const { items } = usePopularFinds();
  return (
    <div className="space-y-6 md:space-y-10">
      <HomeWall />
      <PopularFinds />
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
  useSearchUrlSync();
  const showHub = useAtomValue(showExplorerHubAtom);
  const hasActiveSearch = useAtomValue(hasActiveSearchAtom);
  const isBrowsingAll = useAtomValue(isBrowsingAllAtom);
  return showHub && !hasActiveSearch && !isBrowsingAll ? <HomeHub /> : <SearchResults />;
};

export default ExplorerView;
