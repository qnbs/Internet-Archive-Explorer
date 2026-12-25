import React from 'react';
import { Icon } from '@/components/icons/Icon';
import { Cover } from '@/components/shelf/Cover';
import { useLanguage } from '@/hooks/useLanguage';
import type { AIArchiveEntry } from '@/types';
import { ICON_OF_TYPE, previewOf } from './entries';

interface AIArchiveItemCardProps {
  entry: AIArchiveEntry;
  isOpen: boolean;
  onOpen: (id: string) => void;
}

/** One text of the AI as a row. */
export const AIArchiveItemCard: React.FC<AIArchiveItemCardProps> = React.memo(
  ({ entry, isOpen, onOpen }) => {
    const { t, language } = useLanguage();
    const kind = t(`aiArchive:types.${entry.type}`);
    const day = new Date(entry.timestamp).toLocaleDateString(language, { dateStyle: 'medium' });
    return (
      <button
        type="button"
        onClick={() => onOpen(entry.id)}
        aria-current={isOpen || undefined}
        className={`flex w-full items-start gap-3 rounded-md border-2 p-2 text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-board ${
          isOpen ? 'border-board bg-raised' : 'border-transparent hover:bg-raised'
        }`}
      >
        {entry.source ? (
          <Cover item={entry.source} isSmall className="h-16 w-12 shrink-0 rounded" />
        ) : (
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-label text-label-ink">
            <Icon name={ICON_OF_TYPE[entry.type]} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 break-words font-semibold leading-snug">
            {entry.source?.title ?? kind}
          </span>
          <span className="block text-sm text-soft">{entry.source ? `${kind}, ${day}` : day}</span>
          <span className="line-clamp-2 break-words text-sm">{previewOf(entry)}</span>
        </span>
      </button>
    );
  },
);
AIArchiveItemCard.displayName = 'AIArchiveItemCard';
