import { useAtomValue } from 'jotai';
import React, { useEffect, useId, useState } from 'react';
import { ChevronDownIcon, ChevronUpIcon } from '@/components/Icons';
import { ResultsGrid } from '@/components/ResultsGrid';
import { Spinner } from '@/components/Spinner';
import { LanguageField } from '@/components/ui/ChoiceField';
import { FIELD_LABEL } from '@/components/ui/formStyles';
import { UploaderCollections } from '@/components/uploader/UploaderCollections';
import { UploaderFavorites } from '@/components/uploader/UploaderFavorites';
import { UploaderHeader } from '@/components/uploader/UploaderHeader';
import { UploaderPostsTab } from '@/components/uploader/UploaderPostsTab';
import { UploaderReviewsTab } from '@/components/uploader/UploaderReviewsTab';
import { type OwnAccountActions, UploaderSidebar } from '@/components/uploader/UploaderSidebar';
import { UploaderWebArchiveTab } from '@/components/uploader/UploaderWebArchiveTab';
import { useLanguage } from '@/hooks/useLanguage';
import { useUploaderStats } from '@/hooks/useUploaderStats';
import { useUploaderTabCounts } from '@/hooks/useUploaderTabCounts';
import { useUploaderUploads } from '@/hooks/useUploaderUploads';
import { defaultUploaderDetailTabAtom } from '@/store/settings';
import type { MediaType, Profile, UploaderTab, View } from '@/types';

interface UploaderDetailViewProps {
  profile: Profile;
  onBack: (returnView?: View) => void;
  returnView?: View;
  /** For the own account in My Archive, in place of the way back. */
  ownAccount?: OwnAccountActions;
}

const UploaderDetailView: React.FC<UploaderDetailViewProps> = ({
  profile,
  onBack,
  returnView,
  ownAccount,
}) => {
  const { t } = useLanguage();
  const languageId = useId();
  const tabIdPrefix = useId();
  const [language, setLanguage] = useState<string>();
  const defaultTab = useAtomValue(defaultUploaderDetailTabAtom);
  const { stats, isLoading: isLoadingStats } = useUploaderStats(profile);
  const { visibleTabs, isLoading: isLoadingTabs } = useUploaderTabCounts(profile);

  const [activeTab, setActiveTab] = useState<UploaderTab>('uploads');
  const [mediaTypeFilter, setMediaTypeFilter] = useState<MediaType | 'all'>('all');
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);

  const {
    results,
    isLoading: isLoadingUploads,
    isLoadingMore,
    error,
    totalResults,
    hasMore,
    lastElementRef,
    onRetry,
    sort,
    setSort,
    sortDirection,
    toggleSortDirection,
  } = useUploaderUploads(profile, mediaTypeFilter, language);

  useEffect(() => {
    if (!isLoadingTabs) {
      // Ensure the default tab is valid and visible, otherwise fallback to the first visible tab.
      const validTabs = new Set(visibleTabs);
      if (validTabs.has(defaultTab)) {
        setActiveTab(defaultTab);
      } else if (visibleTabs.length > 0) {
        setActiveTab(visibleTabs[0]);
      }
    }
  }, [isLoadingTabs, visibleTabs, defaultTab]);

  const renderTabContent = () => {
    if (isLoadingTabs) {
      return (
        <div className="flex justify-center items-center h-64">
          <Spinner size="lg" />
        </div>
      );
    }

    const tabContentWrapperClass = 'animate-fade-in';

    switch (activeTab) {
      case 'uploads':
        return (
          <div className={tabContentWrapperClass}>
            <div className="mb-4 max-w-sm">
              <label htmlFor={languageId} className={FIELD_LABEL}>
                {t('searchPopover:language')}
              </label>
              <LanguageField id={languageId} value={language} onPick={setLanguage} />
            </div>
            <ResultsGrid
              ariaLabel={t('common:searchResultsRegion')}
              results={results}
              isLoading={isLoadingUploads}
              isLoadingMore={isLoadingMore}
              error={error}
              hasMore={hasMore}
              totalResults={totalResults}
              lastElementRef={lastElementRef}
              onRetry={onRetry}
            />
          </div>
        );
      case 'collections':
        return (
          <div className={tabContentWrapperClass}>
            <UploaderCollections profile={profile} />
          </div>
        );
      case 'favorites':
        return (
          <div className={tabContentWrapperClass}>
            <UploaderFavorites profile={profile} />
          </div>
        );
      case 'reviews':
        return (
          <div className={tabContentWrapperClass}>
            <UploaderReviewsTab profile={profile} />
          </div>
        );
      case 'posts':
        return (
          <div className={tabContentWrapperClass}>
            <UploaderPostsTab profile={profile} />
          </div>
        );
      case 'webArchive':
        return (
          <div className={tabContentWrapperClass}>
            <UploaderWebArchiveTab profile={profile} />
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 animate-page-fade-in">
      <aside className="w-full lg:w-1/3 xl:w-1/4 flex-shrink-0">
        <div className="lg:hidden bg-raised rounded-lg mb-4 border border-line">
          <button
            type="button"
            aria-expanded={isSidebarExpanded}
            onClick={() => setIsSidebarExpanded(!isSidebarExpanded)}
            className="w-full min-h-11 flex justify-between items-center p-3 text-ink focus-visible:outline focus-visible:outline-board rounded-lg"
          >
            <span className="font-semibold">{t('uploaderDetail:sidebarMobileToggle')}</span>
            {isSidebarExpanded ? <ChevronUpIcon /> : <ChevronDownIcon />}
          </button>
        </div>
        <div className={`${isSidebarExpanded ? 'block' : 'hidden'} lg:block`}>
          <UploaderSidebar
            profile={profile}
            stats={stats}
            isLoadingStats={isLoadingStats}
            onBack={ownAccount ? undefined : () => onBack(returnView)}
            ownAccount={ownAccount}
          />
        </div>
      </aside>
      <section aria-label={profile.name} className="flex-grow min-w-0">
        <UploaderHeader
          tabIdPrefix={tabIdPrefix}
          visibleTabs={visibleTabs}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          stats={stats}
          activeFilter={mediaTypeFilter}
          onFilterChange={setMediaTypeFilter}
          sort={sort}
          setSort={setSort}
          sortDirection={sortDirection}
          toggleSortDirection={toggleSortDirection}
        />
        <div
          role="tabpanel"
          id={`${tabIdPrefix}-panel-${activeTab}`}
          aria-labelledby={`${tabIdPrefix}-tab-${activeTab}`}
          className="mt-6"
        >
          {renderTabContent()}
        </div>
      </section>
    </div>
  );
};

export default UploaderDetailView;
