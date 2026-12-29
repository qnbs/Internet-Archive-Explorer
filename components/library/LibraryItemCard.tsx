import { Check } from 'lucide-react';
import React from 'react';
import { Cover } from '@/components/shelf/Cover';
import { creditOf } from '@/components/shelf/finds';
import { ItemLanguages } from '@/components/ui/ItemLanguages';
import { useLanguage } from '@/hooks/useLanguage';
import type { LibraryItem } from '@/types';
import { accessLabel } from '@/utils/bookLending';

interface LibraryItemCardProps {
  item: LibraryItem;
  onClick: (identifier: string) => void;
  /** The find whose details are open. */
  isOpen: boolean;
  isSelecting: boolean;
  isSelected: boolean;
  /** The beginning of the own notes, where they are what the list is about. */
  note?: string;
}

/** Only the drawing. The row itself is the checkbox. */
const CheckBox: React.FC<{ isChecked: boolean }> = ({ isChecked }) => (
  <span
    aria-hidden="true"
    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border-2 border-edge ${isChecked ? 'bg-label text-label-ink' : ''}`}
  >
    {isChecked && <Check className="h-4 w-4" strokeWidth={3} />}
  </span>
);

const Description: React.FC<{ item: LibraryItem; note?: string }> = ({ item, note }) => {
  const { t } = useLanguage();
  const access = accessLabel(item);
  return (
    <span className="min-w-0 flex-1">
      <span className="line-clamp-2 break-words font-semibold leading-snug">{item.title}</span>
      <span className="line-clamp-1 break-all text-sm text-soft">{creditOf(item)}</span>
      {note && (
        <span className="line-clamp-3 break-words border-l-4 border-stripe pl-2">{note}</span>
      )}
      <ItemLanguages value={item.language} />
      {access && <span className="block text-sm text-soft">{t(`itemCard:${access}`)}</span>}
      {item.tags.length > 0 && (
        <span className="line-clamp-1 break-all text-sm text-link">{item.tags.join(', ')}</span>
      )}
    </span>
  );
};

/** One find as a row. While selecting, the row works like a checkbox. */
export const LibraryItemCard: React.FC<LibraryItemCardProps> = React.memo(
  ({ item, onClick, isOpen, isSelecting, isSelected, note }) => {
    const isMarked = isSelecting ? isSelected : isOpen;
    return (
      <button
        type="button"
        onClick={() => onClick(item.identifier)}
        role={isSelecting ? 'checkbox' : undefined}
        aria-checked={isSelecting ? isSelected : undefined}
        aria-current={!isSelecting && isOpen ? true : undefined}
        className={`flex w-full items-center gap-3 rounded-md border-2 p-2 text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-board ${
          isMarked ? 'border-board bg-raised' : 'border-transparent hover:bg-raised'
        }`}
      >
        {isSelecting && <CheckBox isChecked={isSelected} />}
        <Cover item={item} isSmall className="h-16 w-12 shrink-0 rounded" />
        <Description item={item} note={note} />
      </button>
    );
  },
);
LibraryItemCard.displayName = 'LibraryItemCard';
