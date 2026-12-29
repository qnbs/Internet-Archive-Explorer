import { atom } from 'jotai';
import { v4 as uuidv4 } from 'uuid';
import { type ArchiveItemSummary, type LibraryItem, type UserCollection } from '@/types';
import { safeAtomWithStorage } from './safeStorage';

export const STORAGE_KEYS = {
  libraryItems: 'app-library-items-v2',
  uploaderFavorites: 'app-uploader-favorites-v1',
  userCollections: 'app-user-collections-v1',
};

// --- Library Items (Favorited Items) ---
export const libraryItemsAtom = safeAtomWithStorage<Record<string, LibraryItem>>(
  STORAGE_KEYS.libraryItems,
  {},
);

export const libraryItemIdentifiersAtom = atom(
  (get) => new Set(Object.keys(get(libraryItemsAtom))),
);

export const addLibraryItemAtom = atom(null, (get, set, item: ArchiveItemSummary) => {
  const currentItems = get(libraryItemsAtom);
  if (currentItems[item.identifier]) return;

  const newItem: LibraryItem = {
    ...item,
    notes: '',
    tags: [],
    addedAt: Date.now(),
    collections: [],
  };
  set(libraryItemsAtom, { ...currentItems, [item.identifier]: newItem });
});

/** Takes finds out of the library, and out of all collections with them. */
export const removeLibraryItemsAtom = atom(null, (_get, set, identifiers: string[]) => {
  const gone = new Set(identifiers);
  set(libraryItemsAtom, (items) =>
    Object.fromEntries(Object.entries(items).filter(([identifier]) => !gone.has(identifier))),
  );
  set(userCollectionsAtom, (collections) => collections.map((entry) => without(entry, gone)));
});

export const removeLibraryItemAtom = atom(null, (_get, set, identifier: string) =>
  set(removeLibraryItemsAtom, [identifier]),
);

export const updateLibraryItemNotesAtom = atom(
  null,
  (_get, set, { id, notes }: { id: string; notes: string }) => {
    set(libraryItemsAtom, (items) => {
      if (items[id]) {
        return { ...items, [id]: { ...items[id], notes } };
      }
      return items;
    });
  },
);

export const updateLibraryItemTagsAtom = atom(
  null,
  (_get, set, { id, tags }: { id: string; tags: string[] }) => {
    set(libraryItemsAtom, (items) => {
      if (items[id]) {
        return { ...items, [id]: { ...items[id], tags } };
      }
      return items;
    });
  },
);

// --- Uploader Favorites ---
const storedUploaderFavoritesAtom = safeAtomWithStorage<string[]>(
  STORAGE_KEYS.uploaderFavorites,
  [],
);

/** Curated profiles that are found by another name today. Older lists and backups have the old one. */
const RENAMED_PROFILES: ReadonlyMap<string, string> = new Map([
  ['jason@textfiles.com', 'Jason Scott'],
]);

export const uploaderFavoritesAtom = atom(
  (get) => [
    ...new Set(get(storedUploaderFavoritesAtom).map((id) => RENAMED_PROFILES.get(id) ?? id)),
  ],
  (get, set, update: string[] | ((followed: string[]) => string[])) => {
    const next = typeof update === 'function' ? update(get(uploaderFavoritesAtom)) : update;
    set(storedUploaderFavoritesAtom, next);
  },
);

export const uploaderFavoriteSetAtom = atom((get) => new Set(get(uploaderFavoritesAtom)));

export const addUploaderFavoriteAtom = atom(null, (get, set, identifier: string) => {
  const current = get(uploaderFavoritesAtom);
  if (current.includes(identifier)) return;
  set(uploaderFavoritesAtom, [identifier, ...current]);
});

export const removeUploaderFavoriteAtom = atom(null, (_get, set, identifier: string) => {
  set(uploaderFavoritesAtom, (favs) => favs.filter((id) => id !== identifier));
});

// --- User Collections ---
const without = (collection: UserCollection, gone: ReadonlySet<string>): UserCollection => ({
  ...collection,
  itemIdentifiers: collection.itemIdentifiers.filter((identifier) => !gone.has(identifier)),
});

export const userCollectionsAtom = safeAtomWithStorage<UserCollection[]>(
  STORAGE_KEYS.userCollections,
  [],
);

export const createCollectionAtom = atom(null, (_get, set, name: string): UserCollection => {
  const newCollection: UserCollection = { id: uuidv4(), name, itemIdentifiers: [] };
  set(userCollectionsAtom, (collections) => [...collections, newCollection]);
  return newCollection;
});

export const deleteCollectionAtom = atom(null, (_get, set, id: string) => {
  set(userCollectionsAtom, (collections) => collections.filter((c) => c.id !== id));
});

export const updateCollectionNameAtom = atom(
  null,
  (_get, set, { id, newName }: { id: string; newName: string }) => {
    set(userCollectionsAtom, (collections) =>
      collections.map((c) => (c.id === id ? { ...c, name: newName } : c)),
    );
  },
);

export const addItemsToCollectionAtom = atom(
  null,
  (_get, set, { collectionId, itemIds }: { collectionId: string; itemIds: string[] }) => {
    set(userCollectionsAtom, (collections) =>
      collections.map((c) => {
        if (c.id === collectionId) {
          const newIds = new Set([...c.itemIdentifiers, ...itemIds]);
          return { ...c, itemIdentifiers: Array.from(newIds) };
        }
        return c;
      }),
    );
  },
);

/** The finds stay in the library. */
export const removeItemsFromCollectionAtom = atom(
  null,
  (_get, set, { collectionId, itemIds }: { collectionId: string; itemIds: string[] }) => {
    const gone = new Set(itemIds);
    set(userCollectionsAtom, (collections) =>
      collections.map((entry) => (entry.id === collectionId ? without(entry, gone) : entry)),
    );
  },
);

// --- User Tags ---
export const allTagsAtom = atom((get) => {
  const items = Object.values(get(libraryItemsAtom)) as LibraryItem[];
  const tags = new Set<string>();
  items.forEach((item) => {
    item.tags.forEach((tag) => tags.add(tag));
  });
  return Array.from(tags).sort();
});

export const addTagsToItemsAtom = atom(
  null,
  (_get, set, { itemIds, tags }: { itemIds: string[]; tags: string[] }) => {
    const idSet = new Set(itemIds);
    set(libraryItemsAtom, (items) => {
      const newItems = { ...items };
      let changed = false;
      idSet.forEach((id) => {
        if (newItems[id]) {
          const newTags = new Set([...newItems[id].tags, ...tags]);
          newItems[id] = { ...newItems[id], tags: Array.from(newTags) };
          changed = true;
        }
      });
      return changed ? newItems : items;
    });
  },
);

// --- Global Library Actions ---
export const clearLibraryAtom = atom(null, (_get, set) => {
  set(libraryItemsAtom, {});
  set(userCollectionsAtom, []);
  set(uploaderFavoritesAtom, []);
});
