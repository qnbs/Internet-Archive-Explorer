import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { Download, RotateCcw, X } from 'lucide-react';
import { useEffect } from 'react';
import { useDownloadManager } from '@/hooks/useDownloadManager';
import { useLanguage } from '@/hooks/useLanguage';
import {
  activeDownloadCountAtom,
  type BlockedDownload,
  blockedLinkAtom,
  cancelDownloadAtom,
  clearCompletedDownloadsAtom,
  type DownloadItem,
  downloadManagerOpenAtom,
  downloadQueueAtom,
  progressAtom,
  recoverDownloadsAtom,
  removeDownloadAtom,
} from '@/store/downloads';
import { formatBytes } from '@/utils/formatter';
import { fileUrl, managedSize } from '@/utils/itemFacts';
import { SECONDARY_ACTION } from './ui/formStyles';
import { Modal } from './ui/Modal';

const action = SECONDARY_ACTION + ' active:bg-line motion-reduce:transition-none';

function Progress({ item }: { item: DownloadItem }) {
  const received = useAtomValue(progressAtom).get(item.id) ?? 0;
  const total = item.sizeBytes ?? 0;
  const ratio = total ? received / total : 0;
  const percent = Math.floor(ratio * 100);
  const displayBytes = (bytes: number) => (bytes > 0 ? formatBytes(String(bytes)) : '0 B');
  const summary = `${percent}% · ${displayBytes(received)} / ${displayBytes(total)}`;
  return (
    <div className="space-y-1 text-sm tabular-nums text-soft">
      {summary}
      <div
        role="progressbar"
        aria-label={item.filename}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={summary}
        className="overflow-hidden rounded-full bg-line"
      >
        <div
          className="h-1.5 origin-left bg-board transition-transform duration-150 motion-reduce:transition-none"
          style={{ transform: 'scaleX(' + ratio + ')' }}
        />
      </div>
    </div>
  );
}

function DirectLink({ url }: { url: string }) {
  const { t } = useLanguage();
  return (
    <a
      className="inline-flex min-h-11 items-center text-link underline focus-visible:outline focus-visible:outline-board"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {t('downloads:direct')}
    </a>
  );
}

function Row({ item }: { item: DownloadItem }) {
  const { t } = useLanguage();
  const cancel = useSetAtom(cancelDownloadAtom);
  const remove = useSetAtom(removeDownloadAtom);
  const { startDownload } = useDownloadManager();
  const { filename, identifier, status } = item;
  const url = fileUrl(identifier, filename);
  const bytes = managedSize(String(item.sizeBytes));
  const statusText =
    status === 'done'
      ? t('downloads:done')
      : status === 'error'
        ? t('downloads:failed')
        : status === 'cancelled'
          ? t('downloads:cancelled')
          : null;
  return (
    <li className="flex gap-2 py-3">
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-bold [overflow-wrap:anywhere]">{filename}</p>
        <p className="text-sm text-soft [overflow-wrap:anywhere]">{identifier}</p>
        {status === 'downloading' && (
          <>
            <Progress item={item} />
            <div className="pt-1">
              <button
                type="button"
                className={action}
                aria-label={t('downloads:cancelFile', { name: filename })}
                onClick={() => cancel(item.id)}
              >
                {t('downloads:cancel')}
              </button>
            </div>
          </>
        )}
        <p role="status">{statusText}</p>
        {(status === 'error' || status === 'cancelled') && url && (
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {bytes !== undefined && (
              <button
                type="button"
                className={action}
                aria-label={t('downloads:retryFile', { name: filename })}
                onClick={() => void startDownload(identifier, filename, bytes)}
              >
                <RotateCcw size={18} aria-hidden />
                {t('downloads:retry')}
              </button>
            )}
            <DirectLink url={url} />
          </div>
        )}
      </div>
      <button
        type="button"
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md hover:bg-raised active:bg-line focus-visible:outline focus-visible:outline-board"
        onClick={() => remove(item.id)}
        aria-label={t('downloads:remove', { name: filename })}
      >
        <X size={20} aria-hidden />
      </button>
    </li>
  );
}

const isSettled = (item: DownloadItem) =>
  item.status === 'done' || item.status === 'error' || item.status === 'cancelled';

function BlockedNotice({ blocked, isBusy }: { blocked: BlockedDownload; isBusy: boolean }) {
  const { t } = useLanguage();
  const { startDownload } = useDownloadManager();
  return (
    <div role="alert" className="space-y-2 pt-4">
      <p className="[overflow-wrap:anywhere]">
        {isBusy ? t('downloads:busy') : t('downloads:slotReady', { name: blocked.filename })}
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {!isBusy && (
          <button
            type="button"
            className={action}
            aria-label={t('downloads:retryFile', { name: blocked.filename })}
            onClick={() =>
              void startDownload(blocked.identifier, blocked.filename, blocked.sizeBytes)
            }
          >
            <RotateCcw size={18} aria-hidden />
            {t('downloads:retry')}
          </button>
        )}
        <DirectLink url={blocked.url} />
      </div>
    </div>
  );
}

function DownloadList({ queue }: { queue: DownloadItem[] }) {
  const { t } = useLanguage();
  if (queue.length === 0) return <p className="pt-4">{t('downloads:empty')}</p>;
  return (
    <ul className="divide-y divide-line">
      {queue
        .slice()
        .reverse()
        .map((item) => (
          <Row key={item.id} item={item} />
        ))}
    </ul>
  );
}

export function DownloadManager() {
  const [open, setOpen] = useAtom(downloadManagerOpenAtom);
  const [blocked, setBlocked] = useAtom(blockedLinkAtom);
  const queue = useAtomValue(downloadQueueAtom);
  const count = useAtomValue(activeDownloadCountAtom);
  const clear = useSetAtom(clearCompletedDownloadsAtom);
  const recover = useSetAtom(recoverDownloadsAtom);
  const { t } = useLanguage();
  useEffect(() => {
    recover();
  }, [recover]);
  if (!open)
    return queue.length ? (
      <button
        type="button"
        aria-haspopup="dialog"
        className={action + ' fixed bottom-24 right-4 z-40 bg-raised'}
        onClick={() => setOpen(true)}
        aria-label={t('downloads:toggle')}
      >
        <Download size={18} aria-hidden />
        {t('downloads:title')} {count || null}
      </button>
    ) : null;
  const footer = queue.some(isSettled) ? (
    <button type="button" className={action} onClick={() => clear()}>
      {t('downloads:clearDone')}
    </button>
  ) : undefined;
  return (
    <Modal
      title={t('downloads:title')}
      size="sm"
      subtitle={count ? t('downloads:active', { count }) : undefined}
      closeLabel={t('downloads:close')}
      footer={footer}
      onClose={() => {
        setOpen(false);
        setBlocked(null);
      }}
      bodyClassName="px-4 pb-4"
    >
      {blocked && <BlockedNotice blocked={blocked} isBusy={count >= 2} />}
      <DownloadList queue={queue} />
    </Modal>
  );
}
