import { useAtomValue, useSetAtom } from 'jotai';
import { Plus } from 'lucide-react';
import type React from 'react';
import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/iconPaths';
import { kindOf } from '@/components/shelf/finds';
import { useLanguage } from '@/hooks/useLanguage';
import { modalAtom } from '@/store/app';
import { allTagsAtom, libraryItemsAtom, userCollectionsAtom } from '@/store/favorites';
import { type LibraryFilter, MediaType } from '@/types';
import { countKinds, filterLibrary } from '@/utils/library';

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

const isSame = (first: LibraryFilter, second: LibraryFilter) =>
  JSON.stringify(first) === JSON.stringify(second);

interface EntryProps {
  icon: IconName;
  label: string;
  count?: number;
  isActive: boolean;
  onClick: () => void;
}

const Entry: React.FC<EntryProps> = ({ icon, label, count, isActive, onClick }) => (
  <li>
    <button
      type="button"
      onClick={onClick}
      aria-current={isActive || undefined}
      className={`flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left font-semibold focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board ${
        isActive
          ? 'bg-label text-label-ink shadow-[inset_0_-4px_0_rgb(var(--stripe))]'
          : 'text-ink hover:bg-raised'
      }`}
    >
      <Icon name={icon} className="h-5 w-5" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count !== undefined && (
        <span className={`tabular-nums ${isActive ? '' : 'text-soft'}`}>{count}</span>
      )}
    </button>
  </li>
);

const Group: React.FC<{
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, action, children }) => (
  <section aria-label={title}>
    <div className="flex min-h-11 items-center justify-between border-b-2 border-line pl-3">
      <h2 className="font-sans text-sm font-semibold text-soft">{title}</h2>
      {action}
    </div>
    <ul className="pt-1">{children}</ul>
  </section>
);

interface LibraryNavProps {
  filter: LibraryFilter;
  onChange: (filter: LibraryFilter) => void;
  /** Called before another dialog opens. */
  onLeave?: () => void;
}

/** All shelves of the library: overview, kinds, own collections and tags. */
export const LibraryNav: React.FC<LibraryNavProps> = ({ filter, onChange, onLeave }) => {
  const { t } = useLanguage();
  const setModal = useSetAtom(modalAtom);
  const items = Object.values(useAtomValue(libraryItemsAtom));
  const collections = useAtomValue(userCollectionsAtom);
  const tags = useAtomValue(allTagsAtom);
  const kinds = countKinds(items);

  const entry = (icon: IconName, label: string, target: LibraryFilter, count?: number) => (
    <Entry
      key={JSON.stringify(target)}
      icon={icon}
      label={label}
      count={count ?? filterLibrary(items, target, collections).length}
      isActive={isSame(filter, target)}
      onClick={() => onChange(target)}
    />
  );

  return (
    <nav aria-label={t('favorites:library.shelves')} className="space-y-4">
      <ul>
        <Entry
          icon="home"
          label={t('favorites:library.overview')}
          isActive={filter.type === 'dashboard'}
          onClick={() => onChange({ type: 'dashboard' })}
        />
        {entry('crate', t('favorites:library.all'), { type: 'all' })}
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
      <Group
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
        {collections.map(({ id, name }) => entry('box', name, { type: 'collection', id }))}
        {collections.length === 0 && (
          <li className="px-3 py-2 text-soft">{t('favorites:library.noCollections')}</li>
        )}
      </Group>
      <Group title={t('favorites:library.tags')}>
        {tags.map((tag) => entry('save', tag, { type: 'tag', tag }))}
        {entry('box', t('favorites:library.untagged'), { type: 'untagged' })}
      </Group>
    </nav>
  );
};
