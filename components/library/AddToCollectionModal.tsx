import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { useState } from 'react';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import {
  addItemsToCollectionAtom,
  createCollectionAtom,
  userCollectionsAtom,
} from '@/store/favorites';
import { FIELD, FIELD_LABEL, PRIMARY_ACTION } from '../ui/formStyles';
import { Modal } from '../ui/Modal';

/** The choice to create a collection. No real one has this id. */
const NEW = 'new';

interface AddToCollectionModalProps {
  itemIds: string[];
  onClose: () => void;
}

export const AddToCollectionModal: React.FC<AddToCollectionModalProps> = ({ itemIds, onClose }) => {
  const { t } = useLanguage();
  const collections = useAtomValue(userCollectionsAtom);
  const addItemsToCollection = useSetAtom(addItemsToCollectionAtom);
  const { addToast } = useToast();
  const createCollection = useSetAtom(createCollectionAtom);
  const [chosenId, setChosenId] = useState(collections.length > 0 ? '' : NEW);
  const [name, setName] = useState('');
  const isNew = chosenId === NEW;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const newName = name.trim();
    if (isNew && !newName) return;
    const collection = isNew
      ? createCollection(newName)
      : collections.find(({ id }) => id === chosenId);
    if (!collection) return;
    addItemsToCollection({ collectionId: collection.id, itemIds });
    addToast(
      t('favorites:bulkActions.addedToCollection', {
        count: itemIds.length,
        collectionName: collection.name,
      }),
      'success',
    );
    onClose();
  };

  return (
    <Modal
      title={t('favorites:bulkActions.addToCollection')}
      onClose={onClose}
      size="sm"
      footer={
        <button
          type="submit"
          form="add-to-collection-form"
          disabled={!(isNew ? name.trim() : chosenId)}
          className={PRIMARY_ACTION}
        >
          {t(
            isNew ? 'favorites:bulkActions.createAndAdd' : 'favorites:bulkActions.addToCollection',
          )}
        </button>
      }
    >
      <form id="add-to-collection-form" onSubmit={handleSubmit} className="space-y-4">
        {collections.length > 0 && (
          <div>
            <label htmlFor="collection-select" className={FIELD_LABEL}>
              {t('favorites:bulkActions.selectCollection')}
            </label>
            <select
              id="collection-select"
              data-autofocus
              value={chosenId}
              onChange={(event) => setChosenId(event.target.value)}
              className={FIELD}
            >
              <option value="" disabled>
                -- {t('favorites:bulkActions.selectCollection')} --
              </option>
              {collections.map((collection) => (
                <option key={collection.id} value={collection.id}>
                  {collection.name}
                </option>
              ))}
              <option value={NEW}>{t('favorites:bulkActions.newCollection')}</option>
            </select>
          </div>
        )}
        {isNew && (
          <div>
            <label htmlFor="collection-name" className={FIELD_LABEL}>
              {t('favorites:modals.newCollectionName')}
            </label>
            <input
              id="collection-name"
              data-autofocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={t('favorites:modals.newCollectionPlaceholder')}
              className={FIELD}
            />
          </div>
        )}
      </form>
    </Modal>
  );
};
