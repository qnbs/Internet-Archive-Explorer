import { atom } from 'jotai';
import { safeAtomWithStorage } from './safeStorage';

export type DownloadStatus = 'queued' | 'downloading' | 'done' | 'error' | 'cancelled';

export interface DownloadItem {
  id: string;
  identifier: string;
  title: string;
  filename: string;
  url: string;
  sizeBytes?: number;
  downloadedBytes: number;
  status: DownloadStatus;
  error?: string;
  addedAt: number;
}

/** Max persisted queue size (evicts finished / queued before rejecting new adds) */
export const DOWNLOAD_QUEUE_MAX_ITEMS = 120;

/** Drop oldest removable rows until length is at or below `cap` (never removes `downloading`). */
export function trimDownloadQueue(queue: DownloadItem[], cap: number): DownloadItem[] {
  if (queue.length <= cap) return queue;
  let next = [...queue];
  const removable = (d: DownloadItem) =>
    d.status === 'done' ||
    d.status === 'error' ||
    d.status === 'cancelled' ||
    d.status === 'queued';
  while (next.length > cap) {
    const candidates = next.filter(removable).sort((a, b) => a.addedAt - b.addedAt);
    if (candidates.length === 0) break;
    const id = candidates[0].id;
    next = next.filter((d) => d.id !== id);
  }
  return next;
}

/** Persisted download history */
export const downloadQueueAtom = safeAtomWithStorage<DownloadItem[]>('download-queue-v1', []);

/** Active download count (derived) */
export const activeDownloadCountAtom = atom(
  (get) =>
    get(downloadQueueAtom).filter((d) => d.status === 'downloading' || d.status === 'queued')
      .length,
);

export interface BlockedDownload {
  id: string;
  identifier: string;
  filename: string;
  sizeBytes: number;
  url: string;
}

/** Session-only handles. Never serialize controllers or write every chunk to disk. */
export const transfersAtom = atom(new Map<string, AbortController>());
export const progressAtom = atom(new Map<string, number>());
export const blockedLinkAtom = atom<BlockedDownload | null>(null);

export const recoverDownloadsAtom = atom(null, (get, set) => {
  const queue = get(downloadQueueAtom);
  const stale = (d: DownloadItem) =>
    (d.status === 'queued' || d.status === 'downloading') && !get(transfersAtom).has(d.id);
  if (queue.some(stale))
    set(
      downloadQueueAtom,
      queue.map((d) => (stale(d) ? { ...d, status: 'error' } : d)),
    );
});

/** Reserve a slot synchronously, including on retry. */
export const addDownloadAtom = atom(
  null,
  (get, set, item: Omit<DownloadItem, 'downloadedBytes' | 'status' | 'addedAt'>) => {
    const queue = get(downloadQueueAtom);
    const previous = queue.find((d) => d.id === item.id);
    if (previous?.status === 'downloading' || previous?.status === 'queued') return false;
    const kept = trimDownloadQueue(
      queue.filter((d) => d.id !== item.id),
      DOWNLOAD_QUEUE_MAX_ITEMS - 1,
    );
    if (kept.length >= DOWNLOAD_QUEUE_MAX_ITEMS) return false;
    set(downloadQueueAtom, [
      ...kept,
      { ...item, downloadedBytes: 0, status: 'downloading', addedAt: Date.now() },
    ]);
    return true;
  },
);

/** Update progress of a download */
export const updateDownloadProgressAtom = atom(
  null,
  (
    get,
    set,
    {
      id,
      downloadedBytes,
      status,
    }: { id: string; downloadedBytes?: number; status?: DownloadStatus },
  ) => {
    set(
      downloadQueueAtom,
      get(downloadQueueAtom).map((d) =>
        d.id === id
          ? {
              ...d,
              ...(downloadedBytes !== undefined ? { downloadedBytes } : {}),
              ...(status ? { status } : {}),
            }
          : d,
      ),
    );
  },
);

/** Cancel an active download in place so the user can retry or open the direct link */
export const cancelDownloadAtom = atom(null, (get, set, id: string) => {
  get(transfersAtom).get(id)?.abort();
  set(forgetTransferAtom, id);
  set(
    downloadQueueAtom,
    get(downloadQueueAtom).map((d) =>
      d.id === id && (d.status === 'downloading' || d.status === 'queued')
        ? { ...d, status: 'cancelled' }
        : d,
    ),
  );
});

/** Remove a download by id */
export const removeDownloadAtom = atom(null, (get, set, id: string) => {
  get(transfersAtom).get(id)?.abort();
  set(forgetTransferAtom, id);
  set(
    downloadQueueAtom,
    get(downloadQueueAtom).filter((d) => d.id !== id),
  );
});

/** Clear completed/errored downloads */
export const clearCompletedDownloadsAtom = atom(null, (get, set) => {
  set(
    downloadQueueAtom,
    get(downloadQueueAtom).filter((d) => d.status === 'queued' || d.status === 'downloading'),
  );
});

/** Is the download manager panel open? */
export const downloadManagerOpenAtom = atom(false);

export const forgetTransferAtom = atom(null, (get, set, id: string) => {
  const active = new Map(get(transfersAtom));
  active.delete(id);
  set(transfersAtom, active);
  const progress = new Map(get(progressAtom));
  progress.delete(id);
  set(progressAtom, progress);
});
