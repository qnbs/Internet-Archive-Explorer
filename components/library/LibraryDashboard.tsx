import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { AIInsightPanel } from '@/components/AIInsightPanel';
import { ContentCarousel } from '@/components/ContentCarousel';
import { AiCorner } from '@/components/hub/AiCorner';
import { EmptyState } from '@/components/ui/EmptyState';
import { PRIMARY_ACTION, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { useNavigation } from '@/hooks/useNavigation';
import { findLibraryConnections } from '@/services/aiService';
import { modalAtom } from '@/store/app';
import { libraryItemsAtom, userCollectionsAtom } from '@/store/favorites';
import { AIGenerationType, type LibraryFilter, type LibraryItem, type LibraryShelf } from '@/types';
import { filterLibrary } from '@/utils/library';

const ROW_LENGTH = 15;
/** Enough for a good suggestion, and little enough for every model. */
const AI_LIMIT = 40;

export const EmptyLibrary: React.FC = () => {
  const { t } = useLanguage();
  const { navigateTo } = useNavigation();
  return (
    <EmptyState title={t('favorites:library.emptyTitle')} text={t('favorites:library.emptyText')}>
      <button type="button" onClick={() => navigateTo('explore')} className={PRIMARY_ACTION}>
        {t('favorites:library.explore')}
      </button>
    </EmptyState>
  );
};

/** Two things AI can do with the own finds: see connections, and sort what has no tags yet. */
const LibraryAi: React.FC<{ items: LibraryItem[] }> = ({ items }) => {
  const { t } = useLanguage();
  const setModal = useSetAtom(modalAtom);
  const untagged = filterLibrary(items, { type: 'untagged' }, []).slice(0, AI_LIMIT);
  return (
    <AiCorner title={t('favorites:library.ai.title')} text={t('favorites:library.ai.text')}>
      <AIInsightPanel
        buttonLabel={t('favorites:library.ai.connections')}
        items={items.slice(0, AI_LIMIT)}
        generationFn={findLibraryConnections}
        generationType={AIGenerationType.LibraryInsight}
      />
      {untagged.length > 0 && (
        <button
          type="button"
          onClick={() =>
            setModal({
              type: 'magicOrganize',
              itemIds: untagged.map(({ identifier }) => identifier),
            })
          }
          className={SECONDARY_ACTION}
        >
          {t('favorites:library.ai.sortUntagged', { count: untagged.length })}
        </button>
      )}
    </AiCorner>
  );
};

/** The latest finds and the own collections, each as a shelf. */
export const LibraryDashboard: React.FC<{ onOpen: (filter: LibraryFilter) => void }> = ({
  onOpen,
}) => {
  const { t } = useLanguage();
  const allItems = Object.values(useAtomValue(libraryItemsAtom));
  const collections = useAtomValue(userCollectionsAtom);
  if (allItems.length === 0) return <EmptyLibrary />;

  const shelf = (title: string, filter: LibraryShelf) => {
    const items = filterLibrary(allItems, filter, collections);
    if (items.length === 0) return null;
    return (
      <ContentCarousel
        key={JSON.stringify(filter)}
        title={title}
        items={items.slice(0, ROW_LENGTH)}
        isLoading={false}
        error={null}
        viewMoreAction={() => onOpen(filter)}
        viewMoreLabel={t('favorites:library.showAll', { count: items.length })}
      />
    );
  };

  return (
    <div className="space-y-8">
      {shelf(t('favorites:library.latest'), { type: 'all' })}
      {collections.map(({ id, name }) => shelf(name, { type: 'collection', id }))}
      <LibraryAi items={filterLibrary(allItems, { type: 'all' }, collections)} />
    </div>
  );
};
