import { useAtomValue } from 'jotai';
import { useLanguage } from '@/hooks/useLanguage';
import { savedSearchesAtom, userCollectionsAtom } from '@/store/favorites';
import type { LibraryFilter } from '@/types';

const NAMES: Partial<Record<LibraryFilter['type'], string>> = {
  dashboard: 'favorites:library.overview',
  tags: 'favorites:library.tagTools.title',
  notes: 'favorites:library.withNotes',
  untagged: 'favorites:library.untagged',
};

/** What the open shelf of the library is called. */
export const useLibraryFilterName = (filter: LibraryFilter): string => {
  const { t } = useLanguage();
  const own = [...useAtomValue(userCollectionsAtom), ...useAtomValue(savedSearchesAtom)];
  if (filter.type === 'tag') return filter.tag;
  if (filter.type === 'mediaType') return t(`favorites:library.kinds.${filter.mediaType}`);
  const known = 'id' in filter && own.find(({ id }) => id === filter.id);
  return known ? known.name : t(NAMES[filter.type] ?? 'favorites:library.all');
};
