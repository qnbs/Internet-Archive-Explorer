import { useAtomValue } from 'jotai';
import { ChevronDown } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { LibraryCollectionView } from '@/components/library/LibraryCollectionView';
import { LibraryDashboard } from '@/components/library/LibraryDashboard';
import { LibraryNav } from '@/components/library/LibraryNav';
import { UploaderFavoritesTab } from '@/components/library/UploaderFavoritesTab';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { Modal } from '@/components/ui/Modal';
import { TabPanel, Tabs } from '@/components/ui/Tabs';
import { useLanguage } from '@/hooks/useLanguage';
import { useLibraryFilterName } from '@/hooks/useLibraryFilterName';
import { useMediaQuery, WIDE_LAYOUT } from '@/hooks/useMediaQuery';
import { userCollectionsAtom } from '@/store/favorites';
import type { LibraryFilter } from '@/types';

const OVERVIEW: LibraryFilter = { type: 'dashboard' };

/** A phone has no room for the list of shelves, so it opens as a dialog. */
const ShelfPicker: React.FC<React.ComponentProps<typeof LibraryNav>> = ({ filter, onChange }) => {
  const { t } = useLanguage();
  const name = useLibraryFilterName(filter);
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-haspopup="dialog"
        className={`w-full ${SECONDARY_ACTION} justify-between`}
      >
        <span className="min-w-0 truncate">{t('favorites:library.shelfNamed', { name })}</span>
        <ChevronDown className="h-5 w-5 shrink-0" aria-hidden />
      </button>
      {isOpen && (
        <Modal title={t('favorites:library.shelves')} onClose={() => setIsOpen(false)} size="sm">
          <LibraryNav
            filter={filter}
            onLeave={() => setIsOpen(false)}
            onChange={(next) => {
              onChange(next);
              setIsOpen(false);
            }}
          />
        </Modal>
      )}
    </>
  );
};

interface FindsProps {
  chosen: LibraryFilter;
  setFilter: (filter: LibraryFilter) => void;
}

const Finds: React.FC<FindsProps> = ({ chosen, setFilter }) => {
  const isWide = useMediaQuery(WIDE_LAYOUT);
  const collections = useAtomValue(userCollectionsAtom);
  // A collection can be deleted while it is open.
  const isGone =
    chosen.type === 'collection' && !collections.some((collection) => collection.id === chosen.id);
  const filter = isGone ? OVERVIEW : chosen;

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
      <div className="shrink-0 lg:w-60">
        {isWide ? (
          <LibraryNav filter={filter} onChange={setFilter} />
        ) : (
          <ShelfPicker filter={filter} onChange={setFilter} />
        )}
      </div>
      <div className="min-w-0 flex-1">
        {filter.type === 'dashboard' ? (
          <LibraryDashboard onOpen={setFilter} />
        ) : (
          <LibraryCollectionView key={JSON.stringify(filter)} filter={filter} />
        )}
      </div>
    </div>
  );
};

const LibraryView: React.FC = () => {
  const { t } = useLanguage();
  const [tab, setTab] = useState<'finds' | 'people'>('finds');
  // Kept here, so that the shelf is still open after a look at the people.
  const [filter, setFilter] = useState<LibraryFilter>(OVERVIEW);
  return (
    <>
      <h1 className="sr-only">{t('sideMenu:library')}</h1>
      <Tabs
        idBase="library"
        label={t('sideMenu:library')}
        tabs={[
          { id: 'finds', label: t('favorites:library.finds') },
          { id: 'people', label: t('favorites:library.people') },
        ]}
        active={tab}
        onChange={setTab}
      />
      <div className="pt-6">
        <TabPanel idBase="library" id={tab}>
          {tab === 'finds' ? (
            <Finds chosen={filter} setFilter={setFilter} />
          ) : (
            <UploaderFavoritesTab />
          )}
        </TabPanel>
      </div>
    </>
  );
};

export default LibraryView;
