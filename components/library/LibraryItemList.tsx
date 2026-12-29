import { useSetAtom } from 'jotai';
import type React from 'react';
import { useCallback, useId, useRef, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { LanguageField } from '@/components/ui/ChoiceField';
import { EmptyState } from '@/components/ui/EmptyState';
import { FIELD, FIELD_LABEL, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useToast } from '@/contexts/ToastContext';
import { useGrowingList } from '@/hooks/useGrowingList';
import { useLanguage } from '@/hooks/useLanguage';
import { useLibraryFilterName } from '@/hooks/useLibraryFilterName';
import { saveSearchAtom } from '@/store/favorites';
import { type LibraryItem, type LibraryShelf, MAX_NAME_LENGTH, type SavedSearch } from '@/types';
import { nameOfLanguage } from '@/utils/itemLanguages';
import { filterByLanguage, plainNote, refineSearch, searchLibrary } from '@/utils/library';
import { LibraryItemCard } from './LibraryItemCard';
import { SelectionBar } from './SelectionBar';

interface LibraryItemListProps {
  items: LibraryItem[];
  shelf: LibraryShelf;
  /** The kept search that is open. */
  search?: SavedSearch;
  openId: string | null;
  onOpen: (id: string) => void;
}

const LibraryLanguageFilter: React.FC<{
  value?: string;
  onChange: (next?: string) => void;
}> = ({ value, onChange }) => {
  const { t } = useLanguage();
  const languageId = useId();
  return (
    <div className="max-w-sm">
      <label htmlFor={languageId} className={FIELD_LABEL}>
        {t('searchPopover:language')}
      </label>
      <LanguageField id={languageId} value={value} onPick={onChange} />
    </div>
  );
};

const SelectionControls: React.FC<{
  selectButtonRef: React.RefObject<HTMLButtonElement | null>;
  isSelecting: boolean;
  onToggle: () => void;
  onSelectAll: () => void;
}> = ({ selectButtonRef, isSelecting, onToggle, onSelectAll }) => {
  const { t } = useLanguage();
  return (
    <>
      <button ref={selectButtonRef} type="button" onClick={onToggle} className={SECONDARY_ACTION}>
        {t(isSelecting ? 'favorites:library.stopSelecting' : 'favorites:library.select')}
      </button>
      {isSelecting && (
        <button type="button" onClick={onSelectAll} className={SECONDARY_ACTION}>
          {t('common:selectAll')}
        </button>
      )}
    </>
  );
};

/** Puts the search of this shelf into the menu of the library. */
const KeepSearch: React.FC<{
  within: Pick<SavedSearch, 'shelf' | 'text' | 'language'>;
  wanted: Pick<SavedSearch, 'text' | 'language'>;
}> = ({ within, wanted }) => {
  const { t, language: appLanguage } = useLanguage();
  const { addToast } = useToast();
  const saveSearch = useSetAtom(saveSearchAtom);
  const shelfName = useLibraryFilterName(within.shelf);
  const search = refineSearch(within, wanted);
  if (!search || !(wanted.text || wanted.language)) return null;
  const { shelf, text, language } = search;
  const keep = () => {
    const name = [
      text,
      language && nameOfLanguage(language, appLanguage),
      shelf.type !== 'all' && shelfName,
    ];
    const { name: savedName } = saveSearch({
      name: name.filter(Boolean).join(', ').slice(0, MAX_NAME_LENGTH),
      shelf,
      text,
      language,
    });
    addToast(t('favorites:library.searches.kept', { name: savedName }), 'success');
  };
  return (
    <button type="button" onClick={keep} className={SECONDARY_ACTION}>
      {t('favorites:library.searches.keep')}
    </button>
  );
};

interface RowsProps {
  items: LibraryItem[];
  /** Not `null` while finds are being selected. */
  picked: ReadonlySet<string> | null;
  openId: string | null;
  hasNotes: boolean;
  onPress: (id: string) => void;
}

const Rows: React.FC<RowsProps> = ({ items, picked, openId, hasNotes, onPress }) => {
  const { t } = useLanguage();
  const { shown, isAll, endRef } = useGrowingList(items);
  if (items.length === 0) return <EmptyState title={t('common:noResultsFound')} />;
  return (
    <>
      <ul className="space-y-1">
        {shown.map((item) => (
          <li key={item.identifier}>
            <LibraryItemCard
              item={item}
              onClick={onPress}
              isOpen={openId === item.identifier}
              isSelecting={picked !== null}
              isSelected={!!picked?.has(item.identifier)}
              note={hasNotes ? plainNote(item.notes) : undefined}
            />
          </li>
        ))}
      </ul>
      {!isAll && <div ref={endRef} className="h-px" />}
    </>
  );
};

/** The finds of a shelf, with a search and a way to pick several of them. */
export const LibraryItemList: React.FC<LibraryItemListProps> = ({
  items,
  shelf,
  search,
  openId,
  onOpen,
}) => {
  const { t } = useLanguage();
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<ReadonlySet<string> | null>(null);
  const isSelecting = picked !== null;
  const [language, setLanguage] = useState<string>();
  const found = searchLibrary(filterByLanguage(items, language), text);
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

  const handleLanguageChange = useCallback(
    (next?: string) => {
      if (next === language) return;
      setPicked(null);
      setLanguage(next);
    },
    [language],
  );

  const selectAllFound = () => setPicked(new Set(found.map(({ identifier }) => identifier)));
  const toggleSelecting = () => setPicked(isSelecting ? null : new Set());

  return (
    <div className="space-y-3">
      <div className="relative">
        <Icon
          name="search"
          className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-soft"
        />
        <input
          type="search"
          maxLength={MAX_NAME_LENGTH}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t('favorites:library.search')}
          aria-label={t('favorites:library.search')}
          className={`${FIELD} pl-10`}
        />
      </div>
      <LibraryLanguageFilter value={language} onChange={handleLanguageChange} />
      <div className="flex flex-wrap gap-2">
        <SelectionControls
          selectButtonRef={selectButtonRef}
          isSelecting={isSelecting}
          onToggle={toggleSelecting}
          onSelectAll={selectAllFound}
        />
        <KeepSearch
          within={search ?? { shelf, text: '' }}
          wanted={{ text: text.trim(), language }}
        />
      </div>
      {isSelecting && (
        <SelectionBar selectedIds={selectedIds} shelf={shelf} onDone={stopSelecting} />
      )}
      <Rows
        key={JSON.stringify([text, language])}
        items={found}
        picked={picked}
        openId={openId}
        hasNotes={shelf.type === 'notes'}
        onPress={isSelecting ? toggle : onOpen}
      />
    </div>
  );
};
