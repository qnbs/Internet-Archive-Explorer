import { useSetAtom } from 'jotai';
import type React from 'react';
import { StarIcon } from '@/components/Icons';
import { useLanguage } from '@/hooks/useLanguage';
import { modalAtom } from '@/store/app';
import { updateLibraryItemNotesAtom, updateLibraryItemTagsAtom } from '@/store/favorites';
import type { LibraryItem } from '@/types';
import { getArchiveThumbnailUrl } from '@/utils/imageUtils';
import { NotesEditor, TagsEditor } from './EntryEditors';

const InfoRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex justify-between items-baseline text-xs">
    <span className="font-semibold text-gray-600 dark:text-gray-400">{label}:</span>
    <span className="text-gray-800 dark:text-gray-200 truncate pl-4" title={value}>
      {value}
    </span>
  </div>
);

/** Editable details of one entry; the caller provides frame and scrolling. */
export const LibraryDetailContent: React.FC<{ selectedItem: LibraryItem }> = ({ selectedItem }) => {
  const { t } = useLanguage();
  const setModal = useSetAtom(modalAtom);
  const updateNotesAtom = useSetAtom(updateLibraryItemNotesAtom);
  const updateTagsAtom = useSetAtom(updateLibraryItemTagsAtom);

  return (
    <div>
      <header className="flex-shrink-0 pb-3 flex items-center gap-3 border-b border-gray-200 dark:border-gray-700">
        <img
          src={getArchiveThumbnailUrl(selectedItem.identifier)}
          alt=""
          className="w-10 h-10 object-cover rounded-md flex-shrink-0"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            if (!target.src.includes('get-item-image.php')) {
              target.src = `https://archive.org/services/get-item-image.php?identifier=${selectedItem.identifier}`;
            }
          }}
        />
        <div className="min-w-0">
          <h2 className="text-md font-bold text-gray-900 dark:text-white truncate">
            {selectedItem.title}
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
            {Array.isArray(selectedItem.creator)
              ? selectedItem.creator.join(', ')
              : selectedItem.creator}
          </p>
        </div>
        <button
          onClick={() => setModal({ type: 'itemDetail', item: selectedItem })}
          className="ml-auto flex-shrink-0 px-3 py-1.5 text-sm font-semibold rounded-lg text-accent-700 dark:text-accent-400 hover:bg-accent-500/10"
        >
          {t('common:viewDetails')}
        </button>
      </header>

      <div className="mt-4 space-y-4">
        <div className="p-3 bg-gray-100 dark:bg-gray-900/50 rounded-lg space-y-1.5">
          <InfoRow
            label={t('common:creator')}
            value={
              Array.isArray(selectedItem.creator)
                ? selectedItem.creator.join(', ')
                : selectedItem.creator || 'N/A'
            }
          />
          <InfoRow
            label={t('common:published')}
            value={new Date(selectedItem.publicdate).getFullYear().toString()}
          />
          <InfoRow label={t('common:mediaType')} value={selectedItem.mediatype} />
        </div>

        <TagsEditor
          tags={selectedItem.tags}
          onChange={(tags) => updateTagsAtom({ id: selectedItem.identifier, tags })}
        />
        <NotesEditor
          key={selectedItem.identifier}
          savedNotes={selectedItem.notes}
          onSave={(notes) => updateNotesAtom({ id: selectedItem.identifier, notes })}
          isRich
        />
      </div>
    </div>
  );
};

/** Detail column next to the list on wide screens. */
export const LibraryDetailPane: React.FC<{ selectedItem: LibraryItem | null }> = ({
  selectedItem,
}) => {
  const { t } = useLanguage();

  if (!selectedItem) {
    return (
      <div className="hidden md:flex flex-col items-center justify-center h-full text-center text-gray-600 dark:text-gray-500 p-8 bg-white dark:bg-gray-800/60 rounded-xl">
        <StarIcon className="w-16 h-16 text-gray-700 mb-4" />
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
          {t('favorites:details.selectItem')}
        </h2>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto rounded-xl bg-white p-4 dark:bg-gray-800/60">
      <LibraryDetailContent selectedItem={selectedItem} />
    </div>
  );
};
