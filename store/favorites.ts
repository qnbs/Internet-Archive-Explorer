import { atom } from 'jotai';
import { v4 as uuidv4 } from 'uuid';
import {
  type ArchiveItemSummary,
  type LibraryItem,
  MAX_TAG_LENGTH,
  type SavedSearch,
  type UserCollection,
} from '@/types';
import { currentIdentifier } from '@/utils/profileUtils';
import { safeAtomWithStorage } from './safeStorage';

export const STORAGE_KEYS = {
  libraryItems: 'app-library-items-v2',
  uploaderFavorites: 'app-uploader-favorites-v1',
  userCollections: 'app-user-collections-v1',
  savedSearches: 'app-library-searches-v1',
};

// --- Library Items (Favorited Items) ---
export const libraryItemsAtom = safeAtomWithStorage<Record<string, LibraryItem>>(
  STORAGE_KEYS.libraryItems,
  {},
);

export const libraryItemIdentifiersAtom = atom(
  (get) => new Set(Object.keys(get(libraryItemsAtom))),
);

const newLibraryItem = (item: ArchiveItemSummary): LibraryItem => ({
  ...item,
  notes: '',
  tags: [],
  addedAt: Date.now(),
  collections: [],
});

export const addLibraryItemAtom = atom(null, (get, set, item: ArchiveItemSummary) => {
  const currentItems = get(libraryItemsAtom);
  if (currentItems[item.identifier]) return;
  set(libraryItemsAtom, { ...currentItems, [item.identifier]: newLibraryItem(item) });
});

interface BestResultUpdate {
  game: ArchiveItemSummary;
  result: string;
  /** Saves the game too if it is not in the library. Without it, a removed game stays away. */
  addsGame?: boolean;
}

export const updateBestResultAtom = atom(
  null,
  (_get, set, { game, result, addsGame }: BestResultUpdate) => {
    const bestResult = result.trim() || undefined;
    set(libraryItemsAtom, (items) => {
      const saved = items[game.identifier];
      if (saved?.bestResult === bestResult || !(saved || addsGame)) return items;
      return { ...items, [game.identifier]: { ...(saved ?? newLibraryItem(game)), bestResult } };
    });
  },
);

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
      if (!items[id] || items[id].notes === notes) return items;
      return { ...items, [id]: { ...items[id], notes, notedAt: Date.now() } };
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

export const uploaderFavoritesAtom = atom(
  // Older lists have the old names of curated profiles.
  (get) => [...new Set(get(storedUploaderFavoritesAtom).map(currentIdentifier))],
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
  // A search in a shelf that is gone would never find anything again.
  set(savedSearchesAtom, (searches) =>
    searches.filter(({ shelf }) => shelf.type !== 'collection' || shelf.id !== id),
  );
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
/** Several tags come out of one field, or from the AI, so a field cannot limit each of them. */
const shorten = (tag: string) => tag.slice(0, MAX_TAG_LENGTH);

export const addTagsToItemsAtom = atom(
  null,
  (_get, set, { itemIds, tags }: { itemIds: string[]; tags: string[] }) => {
    const idSet = new Set(itemIds);
    set(libraryItemsAtom, (items) => {
      const newItems = { ...items };
      let changed = false;
      idSet.forEach((id) => {
        if (newItems[id]) {
          const newTags = new Set([...newItems[id].tags, ...tags.map(shorten)]);
          newItems[id] = { ...newItems[id], tags: Array.from(newTags) };
          changed = true;
        }
      });
      return changed ? newItems : items;
    });
  },
);

/** Renames a tag everywhere. If the new name exists already, both become one. */
export const renameTagAtom = atom(null, (_get, set, { from, to }: { from: string; to: string }) => {
  set(libraryItemsAtom, (items) => changeTags(items, from, to));
  set(savedSearchesAtom, (searches) =>
    searches.map((search) =>
      isAboutTag(search, from) ? { ...search, shelf: { type: 'tag', tag: to } } : search,
    ),
  );
});

/** Takes a tag off all finds. The finds stay. */
export const deleteTagAtom = atom(null, (_get, set, tag: string) => {
  set(libraryItemsAtom, (items) => changeTags(items, tag));
  set(savedSearchesAtom, (searches) => searches.filter((search) => !isAboutTag(search, tag)));
});

// --- Kept Searches ---
export const savedSearchesAtom = safeAtomWithStorage<SavedSearch[]>(STORAGE_KEYS.savedSearches, []);

const isAboutTag = ({ shelf }: SavedSearch, tag: string): boolean =>
  shelf.type === 'tag' && shelf.tag === tag;

const changeTags = (
  items: Record<string, LibraryItem>,
  from: string,
  to?: string,
): Record<string, LibraryItem> =>
  Object.fromEntries(
    Object.entries(items).map(([id, item]) => {
      if (!item.tags.includes(from)) return [id, item];
      const tags = item.tags.flatMap((tag) => (tag === from ? (to ?? []) : tag));
      return [id, { ...item, tags: [...new Set(tags)] }];
    }),
  );

const conditionsOf = ({ shelf, text, language }: Omit<SavedSearch, 'id' | 'name'>) =>
  JSON.stringify([shelf, text, language ?? '']);

/** Keeps a search. The same one is not kept twice. Returns the entry in the list. */
export const saveSearchAtom = atom(
  null,
  (get, set, search: Omit<SavedSearch, 'id'>): SavedSearch => {
    const known = get(savedSearchesAtom).find(
      (other) => conditionsOf(other) === conditionsOf(search),
    );
    if (known) return known;
    const saved = { ...search, id: uuidv4() };
    set(savedSearchesAtom, (searches) => [...searches, saved]);
    return saved;
  },
);

export const renameSavedSearchAtom = atom(
  null,
  (_get, set, { id, newName }: { id: string; newName: string }) => {
    set(savedSearchesAtom, (searches) =>
      searches.map((search) => (search.id === id ? { ...search, name: newName } : search)),
    );
  },
);

export const deleteSavedSearchAtom = atom(null, (_get, set, id: string) => {
  set(savedSearchesAtom, (searches) => searches.filter((search) => search.id !== id));
});

// --- Global Library Actions ---
export const clearLibraryAtom = atom(null, (_get, set) => {
  set(libraryItemsAtom, {});
  set(userCollectionsAtom, []);
  set(savedSearchesAtom, []);
  set(uploaderFavoritesAtom, []);
});
