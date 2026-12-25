import { useAtomValue } from 'jotai';
import type React from 'react';
import { useId } from 'react';
import { useItemDetailContext } from '@/contexts/ItemDetailContext';
import type { ItemDetailTab } from '@/hooks/useItemDetail';
import { useLanguage } from '@/hooks/useLanguage';
import { enableAiFeaturesAtom } from '@/store/settings';
import type { ArchiveItemSummary, ArchiveMetadata } from '@/types';
import { AIToolsTab } from './AIToolsTab';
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

const DetailTabs: React.FC<{ metadata: ArchiveMetadata; onClose: () => void }> = ({
  metadata,
  onClose,
}) => {
  const { t } = useLanguage();
  const { item, activeTab, setActiveTab, plainText, isLoadingText, textError } =
    useItemDetailContext();
  const isAiEnabled = useAtomValue(enableAiFeaturesAtom);
  const idBase = useId();

  const tabs: { id: ItemDetailTab; label: string }[] = [
    { id: 'description', label: t('modals:details.about') },
    { id: 'files', label: t('common:files') },
    { id: 'related', label: t('common:related') },
  ];
  if (item.mediatype === 'texts' && isAiEnabled) {
    tabs.push({ id: 'ai', label: t('common:aiAnalysis') });
  }

  const panels: Readonly<Record<ItemDetailTab, () => React.ReactNode>> = {
    description: () => <ItemDetailDescriptionTab description={metadata.metadata.description} />,
    files: () => <ItemDetailFilesTab files={metadata.files} itemIdentifier={item.identifier} />,
    related: () => <RelatedItems metadata={metadata} currentItemIdentifier={item.identifier} />,
    ai: () => (
      <AIToolsTab
        item={item}
        textContent={plainText}
        isLoadingText={isLoadingText}
        textError={textError}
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
  const { metadata, isLoading, error, fetchMetadata } = useItemDetailContext();
  const { t } = useLanguage();
  // Restricted games cannot be downloaded, but they do start in the browser.
  const isToBorrow =
    metadata?.metadata['access-restricted-item'] === 'true' && !metadata.metadata.emulator;

  return (
    <div
      aria-busy={isLoading}
      className="grid gap-x-6 gap-y-6 md:grid-cols-[minmax(0,1fr)_minmax(15rem,18rem)] md:items-start"
    >
      <div className="min-w-0 space-y-5">
        <ItemStage />
        <ItemActions onEmulate={onEmulate} />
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
        {isToBorrow && (
          <p className="border-l-4 border-stripe pl-3">
            {t('modals:details.restrictedAccessDesc')}
          </p>
        )}
        {metadata && <DetailTabs metadata={metadata} onClose={onClose} />}
      </div>
      <ItemFacts onCreatorSelect={onCreatorSelect} onUploaderSelect={onUploaderSelect} />
    </div>
  );
};
