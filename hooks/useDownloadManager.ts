import { useStore } from 'jotai';
import { useCallback } from 'react';
import { fetchDownload, offerFile } from '@/services/fileDownload';
import {
  addDownloadAtom,
  blockedLinkAtom,
  downloadManagerOpenAtom,
  forgetTransferAtom,
  progressAtom,
  transfersAtom,
  updateDownloadProgressAtom,
} from '@/store/downloads';
import { fileUrl, managedSize } from '@/utils/itemFacts';

type JotaiStore = ReturnType<typeof useStore>;

type TransferSpec = {
  store: JotaiStore;
  id: string;
  identifier: string;
  filename: string;
  sizeBytes: number;
  controller: AbortController;
};

async function runTransfer({
  store,
  id,
  identifier,
  filename,
  sizeBytes,
  controller,
}: TransferSpec) {
  const isCurrent = () => store.get(transfersAtom).get(id) === controller;
  const timer = setTimeout(() => controller.abort(), 60000);
  controller.signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
  try {
    const blob = await fetchDownload({
      identifier,
      filename,
      expected: sizeBytes,
      signal: controller.signal,
      progress: (bytes) => {
        if (isCurrent()) store.set(progressAtom, (prev) => new Map(prev).set(id, bytes));
      },
    });
    if (!isCurrent()) return;
    controller.signal.throwIfAborted();
    offerFile(blob, filename);
    if (isCurrent()) {
      store.set(updateDownloadProgressAtom, { id, status: 'done', downloadedBytes: blob.size });
    }
  } catch {
    if (isCurrent()) store.set(updateDownloadProgressAtom, { id, status: 'error' });
  } finally {
    clearTimeout(timer);
    if (isCurrent()) store.set(forgetTransferAtom, id);
  }
}

export function useDownloadManager() {
  const store = useStore();
  const startDownload = useCallback(
    async (identifier: string, filename: string, sizeBytes: number) => {
      const id = fileUrl(identifier, filename);
      if (!id || managedSize(String(sizeBytes)) === undefined) return;
      store.set(downloadManagerOpenAtom, true);
      store.set(blockedLinkAtom, null);
      const active = store.get(transfersAtom);
      if (active.has(id)) return;
      const queued =
        active.size < 2 &&
        store.set(addDownloadAtom, {
          id,
          identifier,
          title: filename,
          filename,
          url: id,
          sizeBytes,
        });
      if (!queued) {
        store.set(blockedLinkAtom, { id, identifier, filename, sizeBytes, url: id });
        return;
      }
      const controller = new AbortController();
      store.set(transfersAtom, new Map(active).set(id, controller));
      await runTransfer({ store, id, identifier, filename, sizeBytes, controller });
    },
    [store],
  );
  return { startDownload };
}
