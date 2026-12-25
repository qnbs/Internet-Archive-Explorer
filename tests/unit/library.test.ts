import { createStore } from 'jotai';
import { describe, expect, it } from 'vitest';
import {
  libraryItemsAtom,
  removeItemsFromCollectionAtom,
  removeLibraryItemsAtom,
  userCollectionsAtom,
} from '@/store/favorites';
import { type LibraryItem, MediaType } from '@/types';
import { countKinds, filterLibrary, searchLibrary } from '@/utils/library';

const saved = (identifier: string, extra: Partial<LibraryItem> = {}): LibraryItem => ({
  identifier,
  title: identifier,
  publicdate: '',
  mediatype: MediaType.Audio,
  notes: '',
  tags: [],
  collections: [],
  addedAt: 0,
  ...extra,
});
const concert = saved('concert', { mediatype: 'etree' as MediaType, addedAt: 2 });
const book = saved('book', { mediatype: MediaType.Texts, tags: ['sea'], addedAt: 3 });
const song = saved('song', { creator: ['Ada', 'Ben'], addedAt: 1 });
const items = [concert, book, song];
const ids = (finds: LibraryItem[]) => finds.map(({ identifier }) => identifier);

describe('library', () => {
  it('counts and finds concerts as audio', () => {
    expect(countKinds(items).get('audio')).toBe(2);
    const audio = { type: 'mediaType', mediaType: MediaType.Audio } as const;
    expect(ids(filterLibrary(items, audio, []))).toEqual(['concert', 'song']);
  });

  it('filters by tag, by missing tag and by collection', () => {
    const collections = [{ id: 'c', name: 'Trip', itemIdentifiers: ['song'] }];
    expect(ids(filterLibrary(items, { type: 'tag', tag: 'sea' }, collections))).toEqual(['book']);
    expect(ids(filterLibrary(items, { type: 'untagged' }, collections))).toEqual([
      'concert',
      'song',
    ]);
    expect(ids(filterLibrary(items, { type: 'collection', id: 'c' }, collections))).toEqual([
      'song',
    ]);
  });

  it('searches title, authors and tags', () => {
    expect(ids(searchLibrary(items, ' BEN '))).toEqual(['song']);
    expect(ids(searchLibrary(items, 'sea'))).toEqual(['book']);
    expect(searchLibrary(items, '')).toHaveLength(3);
  });

  it('takes a find out of a collection and keeps it in the library', () => {
    const store = createStore();
    store.set(libraryItemsAtom, { song, book });
    store.set(userCollectionsAtom, [{ id: 'c', name: 'Trip', itemIdentifiers: ['song', 'book'] }]);
    store.set(removeItemsFromCollectionAtom, { collectionId: 'c', itemIds: ['song'] });
    expect(store.get(userCollectionsAtom)[0].itemIdentifiers).toEqual(['book']);
    expect(Object.keys(store.get(libraryItemsAtom))).toHaveLength(2);
  });

  it('takes deleted finds out of all collections', () => {
    const store = createStore();
    store.set(libraryItemsAtom, { song, book });
    store.set(userCollectionsAtom, [{ id: 'c', name: 'Trip', itemIdentifiers: ['song', 'book'] }]);
    store.set(removeLibraryItemsAtom, ['song']);
    expect(store.get(userCollectionsAtom)[0].itemIdentifiers).toEqual(['book']);
  });
});
