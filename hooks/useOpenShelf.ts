import { useAtomValue } from 'jotai';
import { libraryItemsAtom, savedSearchesAtom, userCollectionsAtom } from '@/store/favorites';
import type {
  LibraryFilter,
  LibraryItem,
  LibraryShelf,
  SavedSearch,
  UserCollection,
} from '@/types';
import { filterLibrary, runSavedSearch } from '@/utils/library';

export type OpenFilter = Exclude<LibraryFilter, { type: 'dashboard' } | { type: 'tags' }>;

interface OpenShelf {
  shelf: LibraryShelf;
  items: LibraryItem[];
  allItems: LibraryItem[];
  collection?: UserCollection;
  search?: SavedSearch;
}

/** The finds of the open shelf, and what it is if somebody made it. */
export const useOpenShelf = (filter: OpenFilter): OpenShelf => {
  const allItems = Object.values(useAtomValue(libraryItemsAtom));
  const collections = useAtomValue(userCollectionsAtom);
  const searches = useAtomValue(savedSearchesAtom);
  if (filter.type === 'saved') {
    const search = searches.find(({ id }) => id === filter.id);
    const items = search ? runSavedSearch(allItems, search, collections) : [];
    return { shelf: { type: 'all' }, items, allItems, search };
  }
  return {
    shelf: filter,
    items: filterLibrary(allItems, filter, collections),
    allItems,
    collection:
      filter.type === 'collection' ? collections.find(({ id }) => id === filter.id) : undefined,
  };
};

/** Whether a collection or a kept search was deleted, perhaps while it was open. */
export const useIsShelfGone = (filter: LibraryFilter): boolean => {
  const own: Partial<Record<LibraryFilter['type'], { id: string }[]>> = {
    collection: useAtomValue(userCollectionsAtom),
    saved: useAtomValue(savedSearchesAtom),
  };
  const known = own[filter.type];
  return !!known && 'id' in filter && !known.some(({ id }) => id === filter.id);
};
