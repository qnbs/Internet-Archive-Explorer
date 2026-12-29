import { createStore } from 'jotai';
import { describe, expect, it } from 'vitest';
import {
  deleteCollectionAtom,
  deleteTagAtom,
  libraryItemsAtom,
  removeItemsFromCollectionAtom,
  removeLibraryItemsAtom,
  renameTagAtom,
  savedSearchesAtom,
  saveSearchAtom,
  updateLibraryItemNotesAtom,
  userCollectionsAtom,
} from '@/store/favorites';
import { type LibraryItem, MediaType } from '@/types';
import {
  countKinds,
  filterLibrary,
  plainNote,
  refineSearch,
  runSavedSearch,
  searchLibrary,
} from '@/utils/library';
import { sameTags, tagInsights } from '@/utils/tagInsights';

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

describe('notes', () => {
  it('stand in a shelf of their own, the latest change first', () => {
    const store = createStore();
    store.set(libraryItemsAtom, { song, book, concert });
    store.set(updateLibraryItemNotesAtom, { id: 'song', notes: '<p>Hum&nbsp;it &amp; sing</p>' });
    const { song: noted } = store.get(libraryItemsAtom);
    expect(noted.notedAt).toBeGreaterThan(0);
    const older = saved('older', { notes: 'Old', addedAt: 9 });
    // An editor that was emptied leaves tags behind.
    const empty = saved('empty', { notes: '<p><br></p>' });
    const found = filterLibrary([older, empty, noted, book], { type: 'notes' }, []);
    expect(ids(found)).toEqual(['song', 'older']);
    expect(plainNote(noted.notes)).toBe('Hum it & sing');
  });

  it('are searched for what they say, not for how they are formatted', () => {
    const noted = saved('noted', { notes: '<strong>Moon</strong>' });
    expect(searchLibrary([noted], 'strong')).toEqual([]);
    expect(searchLibrary([noted], 'moon')).toEqual([noted]);
  });

  it('keep their date when nothing changed', () => {
    const store = createStore();
    store.set(libraryItemsAtom, { song: { ...song, notes: 'Hum', notedAt: 5 } });
    store.set(updateLibraryItemNotesAtom, { id: 'song', notes: 'Hum' });
    expect(store.get(libraryItemsAtom).song.notedAt).toBe(5);
  });
});

describe('tags', () => {
  const tagged = [
    saved('a', { tags: ['Sci-Fi', 'robots', 'space'] }),
    saved('b', { tags: ['Sci-Fi', 'robots'] }),
    saved('c', { tags: ['sci fi', 'C++'] }),
    saved('d', { tags: ['C#', 'café'] }),
    saved('e', { tags: ['Cafe'] }),
  ];

  it('are counted, with what often stands beside them', () => {
    const [first] = tagInsights(tagged);
    expect(first).toEqual({ tag: 'robots', count: 2, partners: ['Sci-Fi'] });
    expect(tagInsights(tagged).find(({ tag }) => tag === 'space')?.partners).toEqual([]);
  });

  it('are the same if only the writing differs', () => {
    const tags = tagInsights(tagged).map(({ tag }) => tag);
    expect(sameTags(tags)).toEqual([
      ['Sci-Fi', 'sci fi'],
      expect.arrayContaining(['café', 'Cafe']),
    ]);
  });

  it('become one if a tag gets the name of another, also in kept searches', () => {
    const store = createStore();
    store.set(libraryItemsAtom, { a: saved('a', { tags: ['sci fi', 'Sci-Fi', 'robots'] }) });
    const search = { name: 'x', text: 'moon' };
    store.set(saveSearchAtom, { ...search, shelf: { type: 'tag', tag: 'sci fi' } });
    store.set(renameTagAtom, { from: 'sci fi', to: 'Sci-Fi' });
    expect(store.get(libraryItemsAtom).a.tags).toEqual(['Sci-Fi', 'robots']);
    expect(store.get(savedSearchesAtom)[0].shelf).toEqual({ type: 'tag', tag: 'Sci-Fi' });
    store.set(deleteTagAtom, 'Sci-Fi');
    expect(store.get(libraryItemsAtom).a.tags).toEqual(['robots']);
    expect(store.get(savedSearchesAtom)).toEqual([]);
  });
});

describe('kept searches', () => {
  it('find new finds as well, and the same search is kept once', () => {
    const store = createStore();
    const search = { name: 'Ada', shelf: { type: 'all' }, text: 'ada' } as const;
    const first = store.set(saveSearchAtom, search);
    expect(store.set(saveSearchAtom, { ...search, name: 'Again' })).toBe(first);
    expect(store.get(savedSearchesAtom)).toHaveLength(1);
    expect(ids(runSavedSearch(items, first, []))).toEqual(['song']);
    const newer = saved('newer', { creator: 'Ada', addedAt: 7 });
    expect(ids(runSavedSearch([...items, newer], first, []))).toEqual(['newer', 'song']);
  });

  it('keep their conditions when somebody looks further in them', () => {
    const shelf = { type: 'tag', tag: 'sea' } as const;
    const kept = { shelf, text: 'Ada', language: 'ger' };
    expect(refineSearch({ shelf, text: '' }, { text: 'moon' })).toEqual({ shelf, text: 'moon' });
    expect(refineSearch(kept, { text: '', language: 'ger' })).toEqual(kept);
    expect(refineSearch(kept, { text: 'ada lovelace' })).toEqual({ ...kept, text: 'ada lovelace' });
    // One search cannot say both, so it is better not to keep it than to keep something else.
    expect(refineSearch(kept, { text: 'moon' })).toBeNull();
    expect(refineSearch(kept, { text: '', language: 'eng' })).toBeNull();
  });

  it('go with the collection they looked in', () => {
    const store = createStore();
    store.set(userCollectionsAtom, [{ id: 'c', name: 'Trip', itemIdentifiers: [] }]);
    store.set(saveSearchAtom, { name: 'x', shelf: { type: 'collection', id: 'c' }, text: 'x' });
    store.set(deleteCollectionAtom, 'c');
    expect(store.get(savedSearchesAtom)).toEqual([]);
  });
});
