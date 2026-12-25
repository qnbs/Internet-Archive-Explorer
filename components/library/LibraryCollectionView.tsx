import { useAtomValue } from 'jotai';
import type React from 'react';
import { useState } from 'react';
import { LabelHeading } from '@/components/shelf/LabelHeading';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { useLanguage } from '@/hooks/useLanguage';
import { useLibraryFilterName } from '@/hooks/useLibraryFilterName';
import { useMediaQuery, WIDE_LAYOUT } from '@/hooks/useMediaQuery';
import { libraryItemsAtom, userCollectionsAtom } from '@/store/favorites';
import type { LibraryFilter, LibraryItem } from '@/types';
import { takeLostFocus } from '@/utils/focus';
import { filterLibrary } from '@/utils/library';
import { CollectionTools } from './CollectionTools';
import { EmptyLibrary } from './LibraryDashboard';
import { LibraryDetailContent, LibraryDetailPane } from './LibraryDetailPane';
import { LibraryItemList } from './LibraryItemList';

/** The list, with the details beside it, or above it on a small screen. */
const ListAndDetails: React.FC<{ items: LibraryItem[]; filter: LibraryFilter }> = ({
  items,
  filter,
}) => {
  const isWide = useMediaQuery(WIDE_LAYOUT);
  const [openId, setOpenId] = useState<string | null>(null);
  const openItem = items.find(({ identifier }) => identifier === openId) ?? null;
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <LibraryItemList items={items} filter={filter} openId={openId} onOpen={setOpenId} />
      {isWide && <LibraryDetailPane selectedItem={openItem} />}
      {!isWide && openItem && (
        <Modal title={openItem.title} onClose={() => setOpenId(null)} size="full">
          <LibraryDetailContent selectedItem={openItem} hasTitle={false} />
        </Modal>
      )}
    </div>
  );
};

/** One shelf of the library. */
export const LibraryCollectionView: React.FC<{ filter: LibraryFilter }> = ({ filter }) => {
  const { t } = useLanguage();
  const allItems = Object.values(useAtomValue(libraryItemsAtom));
  const collections = useAtomValue(userCollectionsAtom);
  const name = useLibraryFilterName(filter);
  const collection = filter.type === 'collection' && collections.find(({ id }) => id === filter.id);
  const items = filterLibrary(allItems, filter, collections);

  // An own collection can still be renamed or deleted then.
  if (allItems.length === 0 && !collection) return <EmptyLibrary />;
  return (
    <div className="space-y-5">
      <div className="flex border-b-[3px] border-board">
        <LabelHeading>{name}</LabelHeading>
      </div>
      {collection && <CollectionTools collection={collection} />}
      {items.length > 0 ? (
        <ListAndDetails items={items} filter={filter} />
      ) : (
        // The last find may just have been taken out with a button that is gone now.
        <div ref={takeLostFocus} tabIndex={-1} className="outline-none">
          <EmptyState
            title={t('favorites:library.emptyShelfTitle')}
            text={collection ? t('favorites:library.emptyShelfText') : undefined}
          />
        </div>
      )}
    </div>
  );
};
