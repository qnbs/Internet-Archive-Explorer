import { useSetAtom } from 'jotai';
import { Pencil, Trash2 } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import { modalAtom } from '@/store/app';
import {
  deleteCollectionAtom,
  deleteSavedSearchAtom,
  renameSavedSearchAtom,
  updateCollectionNameAtom,
} from '@/store/favorites';
import type { SavedSearch, UserCollection } from '@/types';
import { RenameForm } from './RenameForm';

interface ShelfToolsProps {
  name: string;
  /** Names the field for the new name. */
  label: string;
  onRename: (newName: string) => void;
  onDelete: () => void;
}

/** Rename or delete the open shelf. */
const ShelfTools: React.FC<ShelfToolsProps> = ({ name, label, onRename, onDelete }) => {
  const { t } = useLanguage();
  const [isRenaming, setIsRenaming] = useState(false);
  /** The focus returns to the button that opened the field. */
  const [hasRenamed, setHasRenamed] = useState(false);

  if (isRenaming) {
    const closeForm = () => {
      setIsRenaming(false);
      setHasRenamed(true);
    };
    return <RenameForm name={name} label={label} onRename={onRename} onDone={closeForm} />;
  }
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        autoFocus={hasRenamed}
        onClick={() => setIsRenaming(true)}
        className={SECONDARY_ACTION}
      >
        <Pencil className="h-5 w-5" aria-hidden />
        {t('favorites:library.rename')}
      </button>
      <button type="button" onClick={onDelete} className={SECONDARY_ACTION}>
        <Trash2 className="h-5 w-5" aria-hidden />
        {t('common:delete')}
      </button>
    </div>
  );
};

/** Rename or delete the open collection. The finds in it stay in the library. */
export const CollectionTools: React.FC<{ collection: UserCollection }> = ({ collection }) => {
  const { t } = useLanguage();
  const { id, name } = collection;
  const setModal = useSetAtom(modalAtom);
  const rename = useSetAtom(updateCollectionNameAtom);
  const deleteCollection = useSetAtom(deleteCollectionAtom);
  const { addToast } = useToast();
  return (
    <ShelfTools
      name={name}
      label={t('favorites:modals.newCollectionName')}
      onRename={(newName) => {
        rename({ id, newName });
        addToast(t('favorites:collectionRenamed'), 'success');
      }}
      onDelete={() =>
        setModal({
          type: 'confirmation',
          options: {
            title: t('favorites:library.deleteCollectionTitle', { name }),
            message: t('favorites:library.deleteCollectionText'),
            confirmLabel: t('common:delete'),
            onConfirm: () => deleteCollection(id),
          },
        })
      }
    />
  );
};

/** Rename or delete the open search. It can be made again in no time, so nobody has to confirm. */
export const SavedSearchTools: React.FC<{ search: SavedSearch }> = ({ search }) => {
  const { t } = useLanguage();
  const { id, name } = search;
  const rename = useSetAtom(renameSavedSearchAtom);
  const deleteSearch = useSetAtom(deleteSavedSearchAtom);
  return (
    <ShelfTools
      name={name}
      label={t('favorites:library.searches.name')}
      onRename={(newName) => rename({ id, newName })}
      onDelete={() => deleteSearch(id)}
    />
  );
};
