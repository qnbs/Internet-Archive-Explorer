import { useAtomValue } from 'jotai';
import type React from 'react';
import { useState } from 'react';
import { LibraryCollectionView } from '@/components/library/LibraryCollectionView';
import { LibraryDashboard } from '@/components/library/LibraryDashboard';
import { LibraryNav } from '@/components/library/LibraryNav';
import { UploaderFavoritesTab } from '@/components/library/UploaderFavoritesTab';
import { ShelfPicker } from '@/components/shelf/ShelfNav';
import { TabPanel, Tabs } from '@/components/ui/Tabs';
import { useLanguage } from '@/hooks/useLanguage';
import { useLibraryFilterName } from '@/hooks/useLibraryFilterName';
import { useMediaQuery, WIDE_LAYOUT } from '@/hooks/useMediaQuery';
import { userCollectionsAtom } from '@/store/favorites';
import type { LibraryFilter } from '@/types';

const OVERVIEW: LibraryFilter = { type: 'dashboard' };

interface FindsProps {
  chosen: LibraryFilter;
  setFilter: (filter: LibraryFilter) => void;
}

const Finds: React.FC<FindsProps> = ({ chosen, setFilter }) => {
  const { t } = useLanguage();
  const isWide = useMediaQuery(WIDE_LAYOUT);
  const collections = useAtomValue(userCollectionsAtom);
  // A collection can be deleted while it is open.
  const isGone =
    chosen.type === 'collection' && !collections.some((collection) => collection.id === chosen.id);
  const filter = isGone ? OVERVIEW : chosen;
  const name = useLibraryFilterName(filter);

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
      <div className="shrink-0 lg:w-60">
        {isWide ? (
          <LibraryNav filter={filter} onChange={setFilter} />
        ) : (
          <ShelfPicker
            label={t('favorites:library.shelfNamed', { name })}
            title={t('favorites:library.shelves')}
          >
            {(close) => (
              <LibraryNav
                filter={filter}
                onLeave={close}
                onChange={(next) => {
                  setFilter(next);
                  close();
                }}
              />
            )}
          </ShelfPicker>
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
