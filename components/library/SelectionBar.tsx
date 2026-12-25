import { useSetAtom } from 'jotai';
import { FolderMinus, FolderPlus, Sparkles, Tag, Trash2 } from 'lucide-react';
import type React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { modalAtom } from '@/store/app';
import { removeItemsFromCollectionAtom, removeLibraryItemsAtom } from '@/store/favorites';
import type { LibraryFilter } from '@/types';

const TOOL =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-label-ink hover:bg-black/10 focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-label-ink disabled:opacity-40';

interface SelectionBarProps {
  selectedIds: string[];
  filter: LibraryFilter;
  onDone: () => void;
}

/** What can be done with several finds at once. */
export const SelectionBar: React.FC<SelectionBarProps> = ({ selectedIds, filter, onDone }) => {
  const { t } = useLanguage();
  const setModal = useSetAtom(modalAtom);
  const removeItems = useSetAtom(removeLibraryItemsAtom);
  const removeFromCollection = useSetAtom(removeItemsFromCollectionAtom);
  const count = selectedIds.length;

  const askToDelete = () =>
    setModal({
      type: 'confirmation',
      options: {
        title: t('favorites:bulkActions.deleteTitle', { count }),
        message: t('favorites:bulkActions.deleteMessage', { count }),
        confirmLabel: t('common:delete'),
        onConfirm: () => {
          removeItems(selectedIds);
          onDone();
        },
      },
    });

  const tools = [
    {
      key: 'collection',
      name: t('favorites:bulkActions.addToCollection'),
      Picture: FolderPlus,
      run: () => setModal({ type: 'addToCollection', itemIds: selectedIds }),
    },
    filter.type === 'collection' && {
      key: 'takeOut',
      name: t('favorites:library.takeOut'),
      Picture: FolderMinus,
      run: () => {
        removeFromCollection({ collectionId: filter.id, itemIds: selectedIds });
        onDone();
      },
    },
    {
      key: 'tags',
      name: t('favorites:bulkActions.addTags'),
      Picture: Tag,
      run: () => setModal({ type: 'addTags', itemIds: selectedIds }),
    },
    {
      key: 'organize',
      name: t('favorites:bulkActions.magicOrganize'),
      Picture: Sparkles,
      run: () => setModal({ type: 'magicOrganize', itemIds: selectedIds }),
    },
    { key: 'delete', name: t('common:delete'), Picture: Trash2, run: askToDelete },
  ];

  return (
    <div
      role="group"
      aria-label={t('favorites:library.selection')}
      className="flex flex-wrap items-center justify-between gap-x-2 rounded-md bg-label pl-3 text-label-ink"
    >
      <span role="status" className="py-2 font-semibold">
        {t('favorites:bulkActions.selected', { count })}
      </span>
      <div className="flex">
        {tools.map(
          (tool) =>
            tool && (
              <button
                key={tool.key}
                type="button"
                onClick={tool.run}
                disabled={count === 0}
                aria-label={tool.name}
                title={tool.name}
                className={TOOL}
              >
                <tool.Picture className="h-5 w-5" aria-hidden />
              </button>
            ),
        )}
      </div>
    </div>
  );
};
