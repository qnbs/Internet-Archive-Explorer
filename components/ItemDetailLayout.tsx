import { useAtomValue } from 'jotai';
import type React from 'react';
import { useId } from 'react';
import { BookLendingPanel } from '@/components/books/BookLending';
import { useItemDetailContext } from '@/contexts/ItemDetailContext';
import type { ItemDetailTab } from '@/hooks/useItemDetail';
import { useLanguage } from '@/hooks/useLanguage';
import { enableAiFeaturesAtom } from '@/store/settings';
import type { ArchiveItemSummary, ArchiveMetadata } from '@/types';
import { resolveBookLendingInfo } from '@/utils/bookLending';
import { AIToolsTab } from './AIToolsTab';
import { ContextNote } from './detail/ContextNote';
import { FilmParts } from './detail/FilmParts';
import { ItemActions } from './detail/ItemActions';
import { ItemFacts } from './detail/ItemFacts';
import { ItemStage } from './detail/ItemStage';
import { ItemDetailDescriptionTab } from './ItemDetailDescriptionTab';
import { ItemDetailFilesTab } from './ItemDetailFilesTab';
import { RelatedItems } from './RelatedItems';
import { Spinner } from './Spinner';
import { EmptyState } from './ui/EmptyState';
import { SECONDARY_ACTION } from './ui/formStyles';
import { TabPanel, Tabs } from './ui/Tabs';

interface ItemDetailLayoutProps {
  onCreatorSelect: (creator: string) => void;
  onUploaderSelect: (uploader: string) => void;
  onEmulate: (item: ArchiveItemSummary) => void;
  onClose: () => void;
}

const DetailTabs: React.FC<{
  metadata: ArchiveMetadata;
  isRestricted: boolean;
  isBook: boolean;
  detailsUrl: string | null;
  onClose: () => void;
}> = ({ metadata, isRestricted, isBook, detailsUrl, onClose }) => {
  const { t } = useLanguage();
  const {
    item,
    activeTab,
    setActiveTab,
    plainText,
    isLoadingText,
    textError,
    isFetchingText,
    refetchText,
    film,
  } = useItemDetailContext();
  const isAiEnabled = useAtomValue(enableAiFeaturesAtom);
  const idBase = useId();

  const tabs: { id: ItemDetailTab; label: string }[] = [
    { id: 'description', label: t('modals:details.about') },
    { id: 'files', label: t('common:files') },
    { id: 'related', label: t('common:related') },
  ];
  if (film.parts.length > 1) {
    tabs.unshift({ id: 'parts', label: t('modals:details.parts', { count: film.parts.length }) });
  }
  if (item.mediatype === 'texts' && isAiEnabled) {
    tabs.push({ id: 'ai', label: t('common:aiAnalysis') });
  }

  const panels: Readonly<Record<ItemDetailTab, () => React.ReactNode>> = {
    parts: () => <FilmParts />,
    description: () => <ItemDetailDescriptionTab description={metadata.metadata.description} />,
    files: () => (
      <ItemDetailFilesTab
        files={metadata.files}
        itemIdentifier={item.identifier}
        isRestricted={isRestricted}
        isBook={isBook}
        detailsUrl={detailsUrl}
      />
    ),
    related: () => <RelatedItems metadata={metadata} />,
    ai: () =>
      isRestricted ? (
        <div className="rounded-md border border-edge border-l-4 border-l-stripe bg-page p-4 text-sm text-ink">
          <p>{t('modals:details.restrictedAiNote')}</p>
        </div>
      ) : (
        <AIToolsTab
          key={item.identifier}
          item={item}
          textContent={plainText}
          isLoadingText={isLoadingText}
          textError={textError}
          isRetrying={isFetchingText}
          onRetry={() => void refetchText()}
          onClose={onClose}
        />
      ),
  };

  return (
    <div className="min-w-0 space-y-4">
      <Tabs
        idBase={idBase}
        label={t('modals:details.sections')}
        tabs={tabs}
        active={activeTab}
        onChange={setActiveTab}
      />
      <TabPanel idBase={idBase} id={activeTab}>
        {panels[activeTab]()}
      </TabPanel>
    </div>
  );
};

/** The find comes first: it is there at once, the rest follows when the archive has answered. */
export const ItemDetailLayout: React.FC<ItemDetailLayoutProps> = ({
  onCreatorSelect,
  onUploaderSelect,
  onEmulate,
  onClose,
}) => {
  const {
    item,
    metadata,
    isRestricted,
    isLoading,
    isFetching,
    error,
    fetchMetadata,
    refreshMetadata,
  } = useItemDetailContext();
  const { t } = useLanguage();
  const lending = resolveBookLendingInfo(item, metadata);
  // Restricted games cannot be downloaded, but they do start in the browser.
  const showGenericRestrictedNote = !lending.showLendingPanel && isRestricted;

  return (
    <div
      aria-busy={isLoading}
      className="grid gap-x-6 gap-y-6 md:grid-cols-[minmax(0,1fr)_minmax(15rem,18rem)] md:items-start"
    >
      <div className="min-w-0 space-y-5">
        <ItemStage />
        <ItemActions onEmulate={onEmulate} />
        <ContextNote
          creator={metadata?.metadata.creator ?? item.creator}
          subject={metadata?.metadata.subject ?? item.subject}
        />
        {lending.showLendingPanel && (
          <BookLendingPanel
            lending={lending}
            isRefreshing={isFetching}
            onRefreshMetadata={() => {
              void refreshMetadata();
            }}
          />
        )}
        {isLoading && (
          <div className="flex justify-center py-10">
            <Spinner size="lg" />
          </div>
        )}
        {error && (
          <EmptyState isError title={t('modals:details.loadFailed')} text={error}>
            <button
              type="button"
              onClick={() => {
                void fetchMetadata();
              }}
              className={SECONDARY_ACTION}
            >
              {t('common:retry')}
            </button>
          </EmptyState>
        )}
        {showGenericRestrictedNote && (
          <div className="space-y-2 rounded-md border border-edge border-l-4 border-l-stripe bg-raised p-3 text-sm text-ink">
            <p>{t('modals:details.restrictedAccessDesc')}</p>
            {lending.detailsUrl && (
              <a
                href={lending.detailsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-link underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
              >
                {t('modals:bookReader.openOriginal')}
              </a>
            )}
          </div>
        )}
        {metadata && (
          <DetailTabs
            metadata={metadata}
            isRestricted={isRestricted}
            isBook={lending.isBook}
            detailsUrl={lending.detailsUrl}
            onClose={onClose}
          />
        )}
      </div>
      <ItemFacts onCreatorSelect={onCreatorSelect} onUploaderSelect={onUploaderSelect} />
    </div>
  );
};
