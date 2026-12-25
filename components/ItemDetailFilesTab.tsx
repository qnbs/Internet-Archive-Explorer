import { Download } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import type { ArchiveFile } from '@/types';
import { formatBytes } from '@/utils/formatter';
import { fileUrl } from '@/utils/itemFacts';
import { SECONDARY_ACTION } from './ui/formStyles';

interface ItemDetailFilesTabProps {
  files: ArchiveFile[];
  itemIdentifier: string;
}

/** Some finds have thousands of files. */
const SHOWN_AT_FIRST = 20;

export const ItemDetailFilesTab: React.FC<ItemDetailFilesTabProps> = ({
  files,
  itemIdentifier,
}) => {
  const { t } = useLanguage();
  const [showsAll, setShowsAll] = useState(false);
  const listed = files.filter(({ format }) => format !== 'Metadata' && format !== 'Item Image');
  const shown = showsAll ? listed : listed.slice(0, SHOWN_AT_FIRST);

  return (
    <div className="space-y-4">
      <ul className="divide-y divide-line">
        {shown.map(({ name, format, size }) => (
          <li key={name}>
            <a
              href={fileUrl(itemIdentifier, name)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-12 items-center gap-3 py-2 hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board"
            >
              <Download className="h-5 w-5 shrink-0 text-link" aria-hidden />
              <span className="min-w-0">
                <span className="block font-semibold [overflow-wrap:anywhere]">{name}</span>
                <span className="block text-sm text-soft">
                  {[format, Number(size) > 0 && formatBytes(size)].filter(Boolean).join(', ')}
                </span>
              </span>
            </a>
          </li>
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
