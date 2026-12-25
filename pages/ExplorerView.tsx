import { useAtom, useAtomValue } from 'jotai';
import React from 'react';
import { ContentCarousel } from '@/components/ContentCarousel';
import { DailyInsight } from '@/components/home/DailyInsight';
import { HomeWall } from '@/components/home/HomeWall';
import { OnThisDay } from '@/components/OnThisDay';
import { ResultsGrid } from '@/components/ResultsGrid';
import { CacheAgeIndicator } from '@/components/ui/CacheAgeIndicator';
import { useExplorerSearch } from '@/hooks/useExplorerSearch';
import { useLanguage } from '@/hooks/useLanguage';
import { useSearchUrlSync } from '@/hooks/useSearchUrlSync';
import { useTrendingItems } from '@/hooks/useTrendingItems';
import { lastCacheAgeAtom } from '@/store/cacheAge';
import { facetsAtom, searchQueryAtom } from '@/store/search';
import { showExplorerHubAtom } from '@/store/settings';

const HomeHub: React.FC = () => {
  const { t } = useLanguage();
  const { items, isLoading, error, savedAt, fetchItems } = useTrendingItems();
  return (
    <div className="space-y-6 md:space-y-10">
      <HomeWall />
      <ContentCarousel
        title={t('explorer:trending')}
        items={items}
        isLoading={isLoading}
        error={error}
        onRetry={fetchItems}
        headerAddon={savedAt ? <CacheAgeIndicator cacheTimeMs={savedAt} /> : undefined}
      />
      <OnThisDay />
      <DailyInsight items={items} />
    </div>
  );
};

const ExplorerView: React.FC = () => {
  useSearchUrlSync();

  const [searchQuery] = useAtom(searchQueryAtom);
  const { t } = useLanguage();
  const {
    results,
    isLoading,
    isLoadingMore,
    error,
    totalResults,
    hasMore,
    lastElementRef,
    handleRetry,
  } = useExplorerSearch();
  const showHub = useAtomValue(showExplorerHubAtom);
  const [facets] = useAtom(facetsAtom);
  const lastCacheTime = useAtomValue(lastCacheAgeAtom);

  const hasActiveSearch =
    searchQuery.trim().length > 0 ||
    facets.mediaType.size > 0 ||
    !!facets.collection ||
    !!facets.yearStart ||
    !!facets.yearEnd ||
    facets.availability !== 'all' ||
    !!facets.language;

  if (showHub && !hasActiveSearch) {
    return <HomeHub />;
  }

  return (
    <div className="space-y-4">
      {lastCacheTime ? (
        <div className="flex justify-end">
          <CacheAgeIndicator />
        </div>
      ) : null}
      <ResultsGrid
        ariaLabel={t('common:searchResultsRegion')}
        results={results}
        isLoading={isLoading}
        isLoadingMore={isLoadingMore}
        error={error}
        hasMore={hasMore}
        totalResults={totalResults}
        lastElementRef={lastElementRef}
        onRetry={handleRetry}
        searchQuery={searchQuery}
      />
    </div>
  );
};

export default ExplorerView;
