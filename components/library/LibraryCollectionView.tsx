import type React from 'react';
import { useState } from 'react';
import { LabelHeading } from '@/components/shelf/LabelHeading';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { useLanguage } from '@/hooks/useLanguage';
import { useLibraryFilterName } from '@/hooks/useLibraryFilterName';
import { useMediaQuery, WIDE_LAYOUT } from '@/hooks/useMediaQuery';
import { type OpenFilter, useOpenShelf } from '@/hooks/useOpenShelf';
import type { LibraryItem, LibraryShelf, SavedSearch, UserCollection } from '@/types';
import { takeLostFocus } from '@/utils/focus';
import { nameOfLanguage } from '@/utils/itemLanguages';
import { EmptyLibrary } from './LibraryDashboard';
import { LibraryDetailContent, LibraryDetailPane } from './LibraryDetailPane';
import { LibraryItemList } from './LibraryItemList';
import { CollectionTools, SavedSearchTools } from './ShelfTools';

/** The list, with the details beside it, or above it on a small screen. */
const ListAndDetails: React.FC<{
  items: LibraryItem[];
  shelf: LibraryShelf;
  search?: SavedSearch;
  openItem: LibraryItem | null;
  onOpen: (id: string | null) => void;
}> = ({ items, shelf, search, openItem, onOpen }) => {
  const isWide = useMediaQuery(WIDE_LAYOUT);
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <LibraryItemList
        items={items}
        shelf={shelf}
        search={search}
        openId={openItem?.identifier ?? null}
        onOpen={onOpen}
      />
      {isWide && <LibraryDetailPane selectedItem={openItem} />}
      {!isWide && openItem && (
        <Modal title={openItem.title} onClose={() => onOpen(null)} size="full">
          <LibraryDetailContent selectedItem={openItem} hasTitle={false} />
        </Modal>
      )}
    </div>
  );
};

/** What a kept search looks for, in words. */
const SearchedFor: React.FC<{ search: SavedSearch }> = ({ search }) => {
  const { t, language } = useLanguage();
  const parts = [
    useLibraryFilterName(search.shelf),
    search.text && t('favorites:library.searches.text', { text: search.text }),
    search.language && nameOfLanguage(search.language, language),
  ];
  return <p className="break-words text-soft">{parts.filter(Boolean).join(', ')}</p>;
};

/** What can be changed about a shelf that somebody made. */
const OwnShelf: React.FC<{ collection?: UserCollection; search?: SavedSearch }> = ({
  collection,
  search,
}) => (
  <>
    {collection && <CollectionTools collection={collection} />}
    {search && (
      <>
        <SearchedFor search={search} />
        <SavedSearchTools search={search} />
      </>
    )}
  </>
);

/** One shelf of the library. */
export const LibraryCollectionView: React.FC<{ filter: OpenFilter }> = ({ filter }) => {
  const { t } = useLanguage();
  const { shelf, items, allItems, collection, search } = useOpenShelf(filter);
  const name = useLibraryFilterName(filter);
  const [openId, setOpenId] = useState<string | null>(null);
  // Stays open even if the find leaves the shelf, such as when all of its notes get replaced.
  const openItem = allItems.find(({ identifier }) => identifier === openId) ?? null;

  // An own collection or search can still be renamed or deleted then.
  const isOwn = !!(collection || search);
  if (allItems.length === 0 && !isOwn) return <EmptyLibrary />;
  return (
    <div className="space-y-5">
      <div className="flex border-b-[3px] border-board">
        <LabelHeading>{name}</LabelHeading>
      </div>
      <OwnShelf collection={collection} search={search} />
      {items.length > 0 || openItem ? (
        <ListAndDetails
          items={items}
          shelf={shelf}
          search={search}
          openItem={openItem}
          onOpen={setOpenId}
        />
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
