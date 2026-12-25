import { useAtomValue } from 'jotai';
import { useLanguage } from '@/hooks/useLanguage';
import { userCollectionsAtom } from '@/store/favorites';
import type { LibraryFilter } from '@/types';

/** What the open shelf of the library is called. */
export const useLibraryFilterName = (filter: LibraryFilter): string => {
  const { t } = useLanguage();
  const collections = useAtomValue(userCollectionsAtom);
  switch (filter.type) {
    case 'dashboard':
      return t('favorites:library.overview');
    case 'collection':
      return collections.find(({ id }) => id === filter.id)?.name ?? t('favorites:library.all');
    case 'tag':
      return filter.tag;
    case 'untagged':
      return t('favorites:library.untagged');
    case 'mediaType':
      return t(`favorites:library.kinds.${filter.mediaType}`);
    default:
      return t('favorites:library.all');
  }
};
