import { useAtomValue, useSetAtom } from 'jotai';
import { Plus } from 'lucide-react';
import type React from 'react';
import type { IconName } from '@/components/icons/iconPaths';
import { kindOf } from '@/components/shelf/finds';
import { ShelfEntry, ShelfGroup } from '@/components/shelf/ShelfNav';
import { useLanguage } from '@/hooks/useLanguage';
import { modalAtom } from '@/store/app';
import {
  libraryItemIdentifiersAtom,
  libraryItemsAtom,
  savedSearchesAtom,
  userCollectionsAtom,
} from '@/store/favorites';
import { type LibraryFilter, MediaType } from '@/types';
import { countKinds, filterLibrary, plainNote, runSavedSearch } from '@/utils/library';
import { countTags } from '@/utils/tagInsights';

const KINDS: readonly { mediaType: MediaType; icon: IconName }[] = [
  { mediaType: MediaType.Movies, icon: 'film' },
  { mediaType: MediaType.Audio, icon: 'audio' },
  { mediaType: MediaType.Texts, icon: 'books' },
  { mediaType: MediaType.Image, icon: 'image' },
  { mediaType: MediaType.Software, icon: 'game' },
  { mediaType: MediaType.Web, icon: 'web' },
  // Collections of the archive, data and everything else without an own kind.
  { mediaType: MediaType.Collection, icon: 'box' },
];

/** More tags than this do not help to find one. The others are on the page with all tags. */
const MAX_TAGS = 12;

const isSame = (first: LibraryFilter, second: LibraryFilter) =>
  JSON.stringify(first) === JSON.stringify(second);

interface LibraryNavProps {
  filter: LibraryFilter;
  onChange: (filter: LibraryFilter) => void;
  /** Called before another dialog opens. */
  onLeave?: () => void;
}

/** All shelves of the library: overview, kinds, own collections, kept searches and tags. */
export const LibraryNav: React.FC<LibraryNavProps> = ({ filter, onChange, onLeave }) => {
  const { t } = useLanguage();
  const setModal = useSetAtom(modalAtom);
  const items = Object.values(useAtomValue(libraryItemsAtom));
  const collections = useAtomValue(userCollectionsAtom);
  const searches = useAtomValue(savedSearchesAtom);
  const identifiers = useAtomValue(libraryItemIdentifiersAtom);
  const tags = countTags(items);
  const kinds = countKinds(items);
  const noteCount = items.filter(({ notes }) => plainNote(notes)).length;
  const shownTags = [...tags.keys()]
    .slice(0, MAX_TAGS)
    .concat(filter.type === 'tag' && tags.has(filter.tag) ? filter.tag : [])
    .sort((first, second) => first.localeCompare(second));

  const entry = (icon: IconName, label: string, target: LibraryFilter, count: number) => (
    <ShelfEntry
      key={JSON.stringify(target)}
      icon={icon}
      label={label}
      count={count}
      isActive={isSame(filter, target)}
      onClick={() => onChange(target)}
    />
  );

  return (
    <nav aria-label={t('favorites:library.shelves')} className="space-y-4">
      <ul>
        <ShelfEntry
          icon="home"
          label={t('favorites:library.overview')}
          isActive={filter.type === 'dashboard'}
          onClick={() => onChange({ type: 'dashboard' })}
        />
        {entry('crate', t('favorites:library.all'), { type: 'all' }, items.length)}
        {noteCount > 0 &&
          entry('scriptorium', t('favorites:library.withNotes'), { type: 'notes' }, noteCount)}
        {KINDS.map(({ mediaType, icon }) => {
          const count = kinds.get(kindOf({ mediatype: mediaType }));
          return (
            !!count &&
            entry(
              icon,
              t(`favorites:library.kinds.${mediaType}`),
              { type: 'mediaType', mediaType },
              count,
            )
          );
        })}
      </ul>
      <ShelfGroup
        title={t('favorites:library.collections')}
        action={
          <button
            type="button"
            onClick={() => {
              onLeave?.();
              setModal({ type: 'newCollection' });
            }}
            aria-label={t('favorites:library.newCollection')}
            title={t('favorites:library.newCollection')}
            className="flex h-11 w-11 items-center justify-center rounded-md text-link hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board"
          >
            <Plus className="h-5 w-5" aria-hidden />
          </button>
        }
      >
        {collections.map(({ id, name, itemIdentifiers }) =>
          entry(
            'box',
            name,
            { type: 'collection', id },
            itemIdentifiers.filter((identifier) => identifiers.has(identifier)).length,
          ),
        )}
        {collections.length === 0 && (
          <li className="px-3 py-2 text-soft">{t('favorites:library.noCollections')}</li>
        )}
      </ShelfGroup>
      {searches.length > 0 && (
        <ShelfGroup title={t('favorites:library.searches.title')}>
          {searches.map((search) =>
            entry(
              'search',
              search.name,
              { type: 'saved', id: search.id },
              runSavedSearch(items, search, collections).length,
            ),
          )}
        </ShelfGroup>
      )}
      <ShelfGroup title={t('favorites:library.tags')}>
        {[...new Set(shownTags)].map((tag) =>
          entry('save', tag, { type: 'tag', tag }, tags.get(tag) ?? 0),
        )}
        {tags.size > 0 &&
          entry('settings', t('favorites:library.tagTools.title'), { type: 'tags' }, tags.size)}
        {entry(
          'box',
          t('favorites:library.untagged'),
          { type: 'untagged' },
          filterLibrary(items, { type: 'untagged' }, []).length,
        )}
      </ShelfGroup>
    </nav>
  );
};
