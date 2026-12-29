import { useSetAtom } from 'jotai';
import type React from 'react';
import { BestResult } from '@/components/games/GamePanel';
import { Cover } from '@/components/shelf/Cover';
import { creditOf, kindOf } from '@/components/shelf/finds';
import { KindLabel } from '@/components/shelf/KindLabel';
import { EmptyState } from '@/components/ui/EmptyState';
import { PRIMARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { modalAtom } from '@/store/app';
import { updateLibraryItemNotesAtom, updateLibraryItemTagsAtom } from '@/store/favorites';
import type { LibraryItem } from '@/types';
import { NotesEditor, TagsEditor } from './EntryEditors';

interface LibraryDetailContentProps {
  selectedItem: LibraryItem;
  /** Off where a dialog already shows the title. */
  hasTitle?: boolean;
}

/** A find with the own tags and notes; the caller provides frame and scrolling. */
export const LibraryDetailContent: React.FC<LibraryDetailContentProps> = ({
  selectedItem,
  hasTitle = true,
}) => {
  const { t } = useLanguage();
  const setModal = useSetAtom(modalAtom);
  const updateNotes = useSetAtom(updateLibraryItemNotesAtom);
  const updateTags = useSetAtom(updateLibraryItemTagsAtom);
  const id = selectedItem.identifier;

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4">
        <Cover item={selectedItem} isSmall className="h-32 w-24 shrink-0 rounded-md" />
        <div className="min-w-0 space-y-2">
          <KindLabel kind={kindOf(selectedItem)} />
          {hasTitle && (
            <h2 className="line-clamp-4 break-words text-xl font-bold">{selectedItem.title}</h2>
          )}
          <p className="line-clamp-2 break-words text-soft">{creditOf(selectedItem)}</p>
          <button
            type="button"
            onClick={() => setModal({ type: 'itemDetail', item: selectedItem })}
            className={PRIMARY_ACTION}
          >
            {t('favorites:library.open')}
          </button>
        </div>
      </div>
      {selectedItem.emulator && <BestResult key={`${id}-result`} game={selectedItem} />}
      <TagsEditor tags={selectedItem.tags} onChange={(tags) => updateTags({ id, tags })} />
      <NotesEditor
        key={id}
        savedNotes={selectedItem.notes}
        onSave={(notes) => updateNotes({ id, notes })}
        isRich
      />
    </div>
  );
};

/** The details next to the list on wide screens. They stay in sight while the list scrolls. */
export const LibraryDetailPane: React.FC<{ selectedItem: LibraryItem | null }> = ({
  selectedItem,
}) => {
  const { t } = useLanguage();
  if (!selectedItem) return <EmptyState title={t('favorites:details.selectItem')} />;
  return (
    <div className="sticky top-24 max-h-[calc(100dvh-7rem)] self-start overflow-y-auto rounded-lg border-2 border-line p-5">
      <LibraryDetailContent selectedItem={selectedItem} />
    </div>
  );
};
