import { createStore } from 'jotai';
import { describe, expect, it } from 'vitest';
import {
  addDownloadAtom,
  blockedLinkAtom,
  cancelDownloadAtom,
  clearCompletedDownloadsAtom,
  DOWNLOAD_QUEUE_MAX_ITEMS,
  type DownloadItem,
  downloadQueueAtom,
  transfersAtom,
  trimDownloadQueue,
} from '@/store/downloads';

function item(partial: Partial<DownloadItem> & Pick<DownloadItem, 'id' | 'addedAt'>): DownloadItem {
  return {
    identifier: 'x',
    title: 't',
    filename: 'f',
    url: 'https://example.com/f',
    downloadedBytes: 0,
    status: 'queued',
    ...partial,
  };
}

describe('trimDownloadQueue', () => {
  it('returns unchanged when under cap', () => {
    const q = [item({ id: '1', addedAt: 1 })];
    expect(trimDownloadQueue(q, 10)).toEqual(q);
  });

  it('removes oldest done items first', () => {
    const q: DownloadItem[] = [
      item({ id: 'a', addedAt: 1, status: 'done' }),
      item({ id: 'b', addedAt: 2, status: 'queued' }),
      item({ id: 'c', addedAt: 3, status: 'queued' }),
    ];
    const out = trimDownloadQueue(q, 2);
    expect(out.map((d) => d.id)).toEqual(['b', 'c']);
  });

  it('never removes downloading entries', () => {
    const q: DownloadItem[] = [
      item({ id: 'd1', addedAt: 1, status: 'downloading' }),
      item({ id: 'd2', addedAt: 2, status: 'downloading' }),
      item({ id: 'q', addedAt: 3, status: 'queued' }),
    ];
    const out = trimDownloadQueue(q, 2);
    expect(out.map((d) => d.id)).toEqual(['d1', 'd2']);
  });

  it('default cap constant is positive', () => {
    expect(DOWNLOAD_QUEUE_MAX_ITEMS).toBeGreaterThan(10);
  });
});

it.each([true, false])('admits at exactly 120 only with a removable row: %s', (removable) => {
  const store = createStore();
  const full = Array.from({ length: 120 }, (_, i) =>
    item({ id: String(i), addedAt: i, status: i === 1 && removable ? 'done' : 'downloading' }),
  );
  store.set(downloadQueueAtom, full);
  const next = item({ id: 'new', addedAt: 121 });
  store.set(addDownloadAtom, next);
  const queue = store.get(downloadQueueAtom);
  expect(queue).toHaveLength(120);
  expect(queue.some((d) => d.id === 'new')).toBe(removable);
  expect(
    queue.filter((d) => d.status === 'downloading' && d.id !== 'new').map((d) => d.id),
  ).toEqual(full.filter((d) => d.status === 'downloading').map((d) => d.id));
});

it('cancels an active download, evicts cancelled rows at cap, and clears them', () => {
  const store = createStore();
  const controller = new AbortController();
  store.set(downloadQueueAtom, [
    item({ id: 'active', addedAt: 1, status: 'downloading' }),
    item({ id: 'keep', addedAt: 2, status: 'downloading' }),
  ]);
  const blocked = {
    id: 'https://archive.org/download/x/queued',
    identifier: 'x',
    filename: 'queued',
    sizeBytes: 12,
    url: 'https://archive.org/download/x/queued',
  };
  store.set(transfersAtom, new Map([['active', controller]]));
  store.set(blockedLinkAtom, blocked);

  store.set(cancelDownloadAtom, 'active');

  expect(controller.signal.aborted).toBe(true);
  expect(store.get(transfersAtom).has('active')).toBe(false);
  expect(store.get(blockedLinkAtom)).toEqual(blocked);
  expect(store.get(downloadQueueAtom).find((d) => d.id === 'active')?.status).toBe('cancelled');
  expect(trimDownloadQueue(store.get(downloadQueueAtom), 1).map((d) => d.id)).toEqual(['keep']);

  store.set(clearCompletedDownloadsAtom);
  expect(store.get(downloadQueueAtom).map((d) => d.id)).toEqual(['keep']);
});
