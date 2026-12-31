import { createStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { exportAllData, importData } from '@/services/dataService';
import { progressAtom, removeProgressAtom, STORAGE_KEY, saveProgressAtom } from '@/store/progress';
import { MAX_PROGRESS_ENTRIES, type Progress } from '@/types/progress';
import { fileToGoOn, isNearEnd, startOf, withProgress } from '@/utils/progress';

const entry = (more: Partial<Progress> = {}): Progress => ({
  identifier: 'book',
  file: '01.mp3',
  position: 100,
  length: 1800,
  usedAt: 1,
  isFinished: false,
  ...more,
});

describe('the place in a file', () => {
  it('goes back five seconds, and to the beginning after the end', () => {
    expect(startOf(entry())).toBe(95);
    expect(startOf(entry({ position: 3 }))).toBe(0);
    expect(startOf(entry({ position: 1790, isFinished: true }))).toBe(0);
    expect(startOf(undefined)).toBe(0);
  });

  it('starts a song from its beginning in a row, but not a chapter', () => {
    expect(startOf(entry({ length: 200 }), true)).toBe(0);
    expect(startOf(entry({ length: 200 }))).toBe(95);
    expect(startOf(entry(), true)).toBe(95);
  });

  it('knows the end, also of something short', () => {
    expect(isNearEnd(1769, 1800)).toBe(false);
    expect(isNearEnd(1771, 1800)).toBe(true);
    expect(isNearEnd(20, 40)).toBe(false);
    expect(isNearEnd(37, 40)).toBe(true);
  });

  it('keeps one entry for each file, the last one used first, and 200 at most', () => {
    const full = Array.from({ length: MAX_PROGRESS_ENTRIES }, (_, index) =>
      entry({ file: `${index}.mp3` }),
    );
    const next = withProgress(full, entry({ file: '7.mp3', position: 500 }));
    expect(next).toHaveLength(MAX_PROGRESS_ENTRIES);
    expect(next[0]).toMatchObject({ file: '7.mp3', position: 500 });
    const more = withProgress(next, entry({ file: 'new.mp3' }));
    expect(more).toHaveLength(MAX_PROGRESS_ENTRIES);
    expect(more.some(({ file }) => file === '199.mp3')).toBe(false);
  });

  it('keeps the place of somebody who begins a finished book again', () => {
    const [again] = withProgress(
      [entry({ position: 1800, isFinished: true })],
      entry({ position: 400 }),
    );
    expect(startOf(again)).toBe(395);
    expect(fileToGoOn([again], 'book', ['01.mp3', '02.mp3'])).toBe('01.mp3');
    // It still counts as heard.
    expect(again.isFinished).toBe(true);
  });

  it('passes over parts that were heard before, unless there is nothing else', () => {
    const done = (file: string) => entry({ file, position: 1800, isFinished: true });
    const files = ['01.mp3', '02.mp3', '03.mp3'];
    expect(fileToGoOn([done('01.mp3'), done('02.mp3')], 'book', files)).toBe('03.mp3');
    const all = [done('01.mp3'), done('02.mp3'), done('03.mp3')];
    expect(fileToGoOn(all, 'book', files)).toBe('02.mp3');
  });

  it('does not count a short look, and does not forget the end because of one', () => {
    expect(withProgress([], entry({ position: 9 }))).toEqual([]);
    const finished = [entry({ position: 1800, isFinished: true })];
    expect(withProgress(finished, entry({ position: 2 }))).toBe(finished);
    expect(withProgress([entry()], entry({ position: 0 }))[0].position).toBe(0);
  });

  it('finds the file to go on with', () => {
    const files = ['01.mp3', '02.mp3', '03.mp3'];
    const list = [entry({ file: '02.mp3' }), entry({ position: 1800, isFinished: true })];
    expect(fileToGoOn(list, 'book', files)).toBe('02.mp3');
    expect(fileToGoOn([entry({ position: 1800, isFinished: true })], 'book', files)).toBe('02.mp3');
    expect(
      fileToGoOn([entry({ file: '03.mp3', position: 1800, isFinished: true })], 'book', files),
    ).toBeUndefined();
    expect(fileToGoOn(list, 'other', files)).toBeUndefined();
    expect(fileToGoOn([entry({ file: 'gone.mp3' })], 'book', files)).toBeUndefined();
  });
});

describe('the store of the places', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  const { usedAt: _, ...place } = entry();
  const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as Progress[];

  it('keeps what another tab has stored in the meantime', () => {
    const [here, there] = [createStore(), createStore()];
    here.get(progressAtom);
    there.set(saveProgressAtom, { ...place, file: 'there.mp3' });
    here.set(saveProgressAtom, place);
    expect(stored().map(({ file }) => file)).toEqual(['01.mp3', 'there.mp3']);
  });

  it('does not bring a removed find back if the storage is full', () => {
    const store = createStore();
    store.set(saveProgressAtom, place);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    store.set(removeProgressAtom, place.identifier);
    store.set(saveProgressAtom, { ...place, identifier: 'other' });
    expect(store.get(progressAtom).map(({ identifier }) => identifier)).toEqual(['other']);
  });

  it('works until the app is closed if the storage is full', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    const store = createStore();
    store.set(saveProgressAtom, place);
    expect(store.get(progressAtom)).toMatchObject([place]);
    // Neither does a second file cost the first one.
    store.set(saveProgressAtom, { ...place, file: '02.mp3' });
    expect(store.get(progressAtom).map(({ file }) => file)).toEqual(['02.mp3', '01.mp3']);
  });

  describe('after the storage was full', () => {
    const names = () => stored().map(({ identifier }) => identifier);
    const whileFull = (change: () => void) => {
      const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('full', 'QuotaExceededError');
      });
      change();
      full.mockRestore();
    };
    const save = (store: ReturnType<typeof createStore>, identifier: string) =>
      store.set(saveProgressAtom, { ...place, identifier });

    it('stores its own changes next to those of another tab', () => {
      // Quick changes can have the same time.
      vi.spyOn(Date, 'now').mockReturnValue(1000);
      const [here, there] = [createStore(), createStore()];
      for (const name of ['gone here', 'gone there', 'old']) save(here, name);
      whileFull(() => {
        save(here, 'new here');
        here.set(removeProgressAtom, 'gone here');
      });
      there.set(removeProgressAtom, 'gone there');
      save(there, 'new there');
      whileFull(() => save(here, 'also new here'));
      save(here, 'last');
      expect(names().sort()).toEqual(['also new here', 'last', 'new here', 'new there', 'old']);
      expect(here.get(progressAtom)).toEqual(stored());
    });

    it('takes the later place if both tabs have changed it', () => {
      const [here, there] = [createStore(), createStore()];
      const clock = vi.spyOn(Date, 'now').mockReturnValue(1000);
      save(here, 'both');
      clock.mockReturnValue(2000);
      whileFull(() => here.set(saveProgressAtom, { ...place, identifier: 'both', position: 100 }));
      clock.mockReturnValue(3000);
      there.set(saveProgressAtom, { ...place, identifier: 'both', position: 200 });
      clock.mockReturnValue(4000);
      save(here, 'last');
      expect(stored().find(({ identifier }) => identifier === 'both')?.position).toBe(200);
    });

    it('notices a change that was not stored behind an entry from the future', () => {
      const store = createStore();
      const future = entry({ identifier: 'future', usedAt: Date.now() + 3_600_000 });
      const old = entry({ identifier: 'old', usedAt: 1 });
      localStorage.setItem(STORAGE_KEY, JSON.stringify([future, old]));
      whileFull(() => save(store, 'old'));
      save(store, 'last');
      expect(stored().find(({ identifier }) => identifier === 'old')?.usedAt).toBeGreaterThan(1);
    });
  });

  it('leaves out damaged entries', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([{ file: 7 }, entry(), null]));
    const store = createStore();
    store.set(saveProgressAtom, { ...place, file: '02.mp3' });
    expect(store.get(progressAtom).map(({ file }) => file)).toEqual(['02.mp3', '01.mp3']);
  });

  it('takes no more than its limit from a backup, and no place behind the end', () => {
    const many = Array.from({ length: 250 }, (_, index) =>
      entry({ file: `${index}.mp3`, usedAt: 1000 - index }),
    );
    const progress = [
      entry({ file: 'odd.mp3', position: 1801 }),
      ...many.slice(100),
      ...many.slice(0, 100),
    ];
    importData(JSON.stringify({ version: 2, progress }));
    expect(stored()).toEqual(many.slice(0, MAX_PROGRESS_ENTRIES));
  });

  it('is part of the backup, and an old backup changes nothing', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([entry(), { identifier: 'damaged' }]));
    const backup = exportAllData();
    localStorage.clear();
    importData(backup);
    expect(stored()).toEqual([entry()]);
    importData(JSON.stringify({ version: 2, searchHistory: [] }));
    expect(stored()).toEqual([entry()]);
  });
});
