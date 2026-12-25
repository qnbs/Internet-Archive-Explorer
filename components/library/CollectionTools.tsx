import { useSetAtom } from 'jotai';
import { Pencil, Trash2 } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { FIELD, PRIMARY_ACTION, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import { modalAtom } from '@/store/app';
import { deleteCollectionAtom, updateCollectionNameAtom } from '@/store/favorites';
import type { UserCollection } from '@/types';

const RenameForm: React.FC<{ collection: UserCollection; onDone: () => void }> = ({
  collection,
  onDone,
}) => {
  const { t } = useLanguage();
  const rename = useSetAtom(updateCollectionNameAtom);
  const { addToast } = useToast();
  const [name, setName] = useState(collection.name);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const newName = name.trim();
    if (newName && newName !== collection.name) {
      rename({ id: collection.id, newName });
      addToast(t('favorites:collectionRenamed'), 'success');
    }
    onDone();
  };

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={(event) => event.key === 'Escape' && onDone()}
      className="flex w-full flex-wrap gap-2"
    >
      <input
        autoFocus
        value={name}
        onChange={(event) => setName(event.target.value)}
        aria-label={t('favorites:modals.newCollectionName')}
        className={`${FIELD} min-w-48 flex-1`}
      />
      <button type="submit" className={PRIMARY_ACTION}>
        {t('common:save')}
      </button>
    </form>
  );
};

/** Rename or delete the open collection. The finds in it stay in the library. */
export const CollectionTools: React.FC<{ collection: UserCollection }> = ({ collection }) => {
  const { t } = useLanguage();
  const setModal = useSetAtom(modalAtom);
  const deleteCollection = useSetAtom(deleteCollectionAtom);
  const [isRenaming, setIsRenaming] = useState(false);
  /** The focus returns to the button that opened the field. */
  const [hasRenamed, setHasRenamed] = useState(false);

  const closeForm = () => {
    setIsRenaming(false);
    setHasRenamed(true);
  };
  if (isRenaming) return <RenameForm collection={collection} onDone={closeForm} />;
  const handleDelete = () =>
    setModal({
      type: 'confirmation',
      options: {
        title: t('favorites:library.deleteCollectionTitle', { name: collection.name }),
        message: t('favorites:library.deleteCollectionText'),
        confirmLabel: t('common:delete'),
        onConfirm: () => deleteCollection(collection.id),
      },
    });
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
      <button type="button" onClick={handleDelete} className={SECONDARY_ACTION}>
        <Trash2 className="h-5 w-5" aria-hidden />
        {t('common:delete')}
      </button>
    </div>
  );
};
