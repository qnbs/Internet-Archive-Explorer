import type React from 'react';
import { useCallback, useRef, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { EmptyState } from '@/components/ui/EmptyState';
import { FIELD, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import type { LibraryFilter, LibraryItem } from '@/types';
import { searchLibrary } from '@/utils/library';
import { LibraryItemCard } from './LibraryItemCard';
import { SelectionBar } from './SelectionBar';

interface LibraryItemListProps {
  items: LibraryItem[];
  filter: LibraryFilter;
  openId: string | null;
  onOpen: (id: string) => void;
}

/** The finds of a shelf, with a search and a way to pick several of them. */
export const LibraryItemList: React.FC<LibraryItemListProps> = ({
  items,
  filter,
  openId,
  onOpen,
}) => {
  const { t } = useLanguage();
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<ReadonlySet<string> | null>(null);
  const isSelecting = picked !== null;
  const found = searchLibrary(items, text);
  // Finds that were taken away meanwhile do not count any more.
  const selectedIds = items
    .map(({ identifier }) => identifier)
    .filter((identifier) => picked?.has(identifier));

  const toggle = useCallback(
    (identifier: string) =>
      setPicked((current) => {
        const next = new Set(current);
        if (!next.delete(identifier)) next.add(identifier);
        return next;
      }),
    [],
  );

  // The bar with the pressed button goes away, so the focus moves to the button above it.
  const selectButtonRef = useRef<HTMLButtonElement>(null);
  const stopSelecting = () => {
    setPicked(null);
    selectButtonRef.current?.focus();
  };

  return (
    <div className="space-y-3">
      <div className="relative">
        <Icon
          name="search"
          className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-soft"
        />
        <input
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t('favorites:library.search')}
          aria-label={t('favorites:library.search')}
          className={`${FIELD} pl-10`}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          ref={selectButtonRef}
          type="button"
          onClick={() => setPicked(isSelecting ? null : new Set())}
          className={SECONDARY_ACTION}
        >
          {t(isSelecting ? 'favorites:library.stopSelecting' : 'favorites:library.select')}
        </button>
        {isSelecting && (
          <button
            type="button"
            onClick={() => setPicked(new Set(found.map(({ identifier }) => identifier)))}
            className={SECONDARY_ACTION}
          >
            {t('common:selectAll')}
          </button>
        )}
      </div>
      {isSelecting && (
        <SelectionBar selectedIds={selectedIds} filter={filter} onDone={stopSelecting} />
      )}
      <ul className="space-y-1">
        {found.map((item) => (
          <li key={item.identifier}>
            <LibraryItemCard
              item={item}
              onClick={isSelecting ? toggle : onOpen}
              isOpen={openId === item.identifier}
              isSelecting={isSelecting}
              isSelected={!!picked?.has(item.identifier)}
            />
          </li>
        ))}
      </ul>
      {found.length === 0 && <EmptyState title={t('common:noResultsFound')} />}
    </div>
  );
};
