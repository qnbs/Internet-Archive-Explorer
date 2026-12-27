import { X } from 'lucide-react';
import type React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import type { WorksetDocument } from '@/types';

interface DocumentListItemProps {
  document: WorksetDocument;
  isSelected: boolean;
  onSelect: () => void;
  onRemove: () => void;
}

export const DocumentListItem: React.FC<DocumentListItemProps> = ({
  document,
  isSelected,
  onSelect,
  onRemove,
}) => {
  const { t } = useLanguage();
  const creatorText = Array.isArray(document.creator)
    ? document.creator.join(', ')
    : document.creator;

  const containerClass = isSelected
    ? 'border-board bg-label text-label-ink shadow-[inset_0_-3px_0_rgb(var(--stripe))]'
    : 'border-edge bg-page text-ink hover:border-board';
  const focusClass = isSelected
    ? 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-label-ink focus-visible:outline-offset-[-2px]'
    : 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board';

  return (
    <div
      className={`flex items-center gap-1 rounded-md border-2 p-1 transition-colors ${containerClass}`}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={isSelected}
        aria-label={t('scriptorium:selectDocumentLabel', { title: document.title })}
        className={`min-h-11 min-w-0 flex-1 rounded px-2 py-1.5 text-left ${focusClass}`}
      >
        <p className="font-semibold leading-snug [overflow-wrap:anywhere] line-clamp-2">
          {document.title}
        </p>
        {creatorText && (
          <p className={`truncate text-xs ${isSelected ? 'text-label-ink/80' : 'text-soft'}`}>
            {creatorText}
          </p>
        )}
      </button>
      <button
        type="button"
        onClick={onRemove}
        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md transition-colors ${focusClass} ${
          isSelected
            ? 'text-label-ink hover:bg-black/10'
            : 'text-soft hover:bg-raised hover:text-ink'
        }`}
        aria-label={`${t('common:remove')} ${document.title}`}
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};
