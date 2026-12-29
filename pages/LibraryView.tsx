import type React from 'react';
import { useRef, useState } from 'react';
import { LibraryCollectionView } from '@/components/library/LibraryCollectionView';
import { LibraryDashboard } from '@/components/library/LibraryDashboard';
import { LibraryNav } from '@/components/library/LibraryNav';
import { TagsOverview } from '@/components/library/TagsOverview';
import { UploaderFavoritesTab } from '@/components/library/UploaderFavoritesTab';
import { ShelfPicker } from '@/components/shelf/ShelfNav';
import { TabPanel, Tabs } from '@/components/ui/Tabs';
import { useLanguage } from '@/hooks/useLanguage';
import { useLibraryFilterName } from '@/hooks/useLibraryFilterName';
import { useMediaQuery, WIDE_LAYOUT } from '@/hooks/useMediaQuery';
import { useIsShelfGone } from '@/hooks/useOpenShelf';
import type { LibraryFilter } from '@/types';

const OVERVIEW: LibraryFilter = { type: 'dashboard' };

interface FindsProps {
  chosen: LibraryFilter;
  setFilter: (filter: LibraryFilter) => void;
}

const OpenPart: React.FC<{ filter: LibraryFilter; onOpen: (filter: LibraryFilter) => void }> = ({
  filter,
  onOpen,
}) => {
  if (filter.type === 'dashboard') return <LibraryDashboard onOpen={onOpen} />;
  if (filter.type === 'tags') return <TagsOverview onOpen={onOpen} />;
  return <LibraryCollectionView key={JSON.stringify(filter)} filter={filter} />;
};

const Finds: React.FC<FindsProps> = ({ chosen, setFilter }) => {
  const { t } = useLanguage();
  const topRef = useRef<HTMLDivElement>(null);
  const open = (next: LibraryFilter) => {
    setFilter(next);
    // The menu is long. Whoever picked something at its end wants to see the start of the shelf.
    if ((topRef.current?.getBoundingClientRect().top ?? 0) < 0) topRef.current?.scrollIntoView();
  };
  const isWide = useMediaQuery(WIDE_LAYOUT);
  const filter = useIsShelfGone(chosen) ? OVERVIEW : chosen;
  const name = useLibraryFilterName(filter);

  return (
    <div ref={topRef} className="flex scroll-mt-24 flex-col gap-6 lg:flex-row lg:gap-8">
      <div className="shrink-0 lg:w-60">
        {isWide ? (
          <LibraryNav filter={filter} onChange={open} />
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
                  open(next);
                  close();
                }}
              />
            )}
          </ShelfPicker>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <OpenPart filter={filter} onOpen={open} />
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
