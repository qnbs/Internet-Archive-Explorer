import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { useState } from 'react';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import { addItemsToCollectionAtom, userCollectionsAtom } from '@/store/favorites';
import { FIELD, FIELD_LABEL, PRIMARY_ACTION } from '../ui/formStyles';
import { Modal } from '../ui/Modal';

interface AddToCollectionModalProps {
  itemIds: string[];
  onClose: () => void;
}

export const AddToCollectionModal: React.FC<AddToCollectionModalProps> = ({ itemIds, onClose }) => {
  const { t } = useLanguage();
  const collections = useAtomValue(userCollectionsAtom);
  const addItemsToCollection = useSetAtom(addItemsToCollectionAtom);
  const { addToast } = useToast();
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('');

  const handleSubmit = () => {
    if (!selectedCollectionId) return;
    addItemsToCollection({ collectionId: selectedCollectionId, itemIds });
    const collectionName = collections.find((c) => c.id === selectedCollectionId)?.name || '';
    addToast(
      t('favorites:bulkActions.addedToCollection', {
        count: itemIds.length,
        collectionName,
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
          type="button"
          onClick={handleSubmit}
          disabled={!selectedCollectionId}
          className={PRIMARY_ACTION}
        >
          {t('favorites:bulkActions.addToCollection')}
        </button>
      }
    >
      <label htmlFor="collection-select" className={FIELD_LABEL}>
        {t('favorites:bulkActions.selectCollection')}
      </label>
      <select
        id="collection-select"
        data-autofocus
        value={selectedCollectionId}
        onChange={(e) => setSelectedCollectionId(e.target.value)}
        className={FIELD}
      >
        <option value="" disabled>
          -- {t('favorites:bulkActions.selectCollection')} --
        </option>
        {collections.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </Modal>
  );
};
