import { Download, ExternalLink } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { useDownloadManager } from '@/hooks/useDownloadManager';
import { useLanguage } from '@/hooks/useLanguage';
import type { ArchiveFile } from '@/types';
import { formatBytes } from '@/utils/formatter';
import { fileUrl, managedSize } from '@/utils/itemFacts';
import { SECONDARY_ACTION } from './ui/formStyles';

interface ItemDetailFilesTabProps {
  files: ArchiveFile[];
  itemIdentifier: string;
}

/** Some finds have thousands of files. */
const SHOWN_AT_FIRST = 20;

const ROW_CLASS =
  'flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-md py-2 text-left hover:bg-raised active:bg-line focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board';
const ICON_LINK_CLASS =
  'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-link hover:bg-raised active:bg-line focus-visible:outline focus-visible:outline-board';

function formatFileMeta(format: string | undefined, size: string | undefined, bytes?: number) {
  return [
    format,
    Number.isSafeInteger(Number(size)) && Number(size) > 0 && formatBytes(size),
    bytes === 0 && '0 B',
  ]
    .filter(Boolean)
    .join(', ');
}

function FileRow({
  file,
  itemIdentifier,
  onStart,
}: {
  file: ArchiveFile;
  itemIdentifier: string;
  onStart: (identifier: string, name: string, bytes: number) => void;
}) {
  const { t } = useLanguage();
  const { name, format, size } = file;
  const url = fileUrl(itemIdentifier, name);
  const bytes = managedSize(size);
  if (!url) {
    return (
      <li className="py-2 text-soft [overflow-wrap:anywhere]">
        {name} · {t('downloads:invalid')}
      </li>
    );
  }
  const info = (
    <>
      <Download className="h-5 w-5 shrink-0 text-link" aria-hidden />
      <span className="min-w-0">
        <span className="block font-semibold [overflow-wrap:anywhere]">{name}</span>
        <span className="block text-sm text-soft">{formatFileMeta(format, size, bytes)}</span>
      </span>
    </>
  );
  return (
    <li className="flex items-center gap-2">
      {bytes !== undefined && (
        <button
          type="button"
          className={ROW_CLASS}
          onClick={() => onStart(itemIdentifier, name, bytes)}
        >
          <span className="sr-only">{t('downloads:startAction')}: </span>
          {info}
        </button>
      )}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('downloads:directFile', { name })}
        className={bytes === undefined ? ROW_CLASS : ICON_LINK_CLASS}
      >
        {bytes === undefined ? info : <ExternalLink size={20} aria-hidden />}
      </a>
    </li>
  );
}

export const ItemDetailFilesTab: React.FC<ItemDetailFilesTabProps> = ({
  files,
  itemIdentifier,
}) => {
  const { t } = useLanguage();
  const { startDownload } = useDownloadManager();
  const [showsAll, setShowsAll] = useState(false);
  const listed = files.filter(({ format }) => format !== 'Metadata' && format !== 'Item Image');
  const shown = showsAll ? listed : listed.slice(0, SHOWN_AT_FIRST);

  return (
    <div className="space-y-4">
      <ul className="divide-y divide-line">
        {shown.map((file) => (
          <FileRow
            key={file.name}
            file={file}
            itemIdentifier={itemIdentifier}
            onStart={(id, name, bytes) => void startDownload(id, name, bytes)}
          />
        ))}
      </ul>
      {listed.length > SHOWN_AT_FIRST && (
        <button
          type="button"
          onClick={() => setShowsAll(!showsAll)}
          aria-expanded={showsAll}
          className={SECONDARY_ACTION}
        >
          {showsAll
            ? t('modals:details.fewerFiles')
            : t('modals:details.allFiles', { count: listed.length })}
        </button>
      )}
    </div>
  );
};
