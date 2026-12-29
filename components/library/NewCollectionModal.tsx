import { useSetAtom } from 'jotai';
import type React from 'react';
import { useState } from 'react';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import { createCollectionAtom } from '@/store/favorites';
import { MAX_NAME_LENGTH } from '@/types';
import { FIELD, FIELD_LABEL, PRIMARY_ACTION } from '../ui/formStyles';
import { Modal } from '../ui/Modal';

interface NewCollectionModalProps {
  onClose: () => void;
}

export const NewCollectionModal: React.FC<NewCollectionModalProps> = ({ onClose }) => {
  const { t } = useLanguage();
  const createCollection = useSetAtom(createCollectionAtom);
  const { addToast } = useToast();
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName) {
      createCollection(trimmedName);
      addToast(t('favorites:modals.collectionCreated', { name: trimmedName }), 'success');
      onClose();
    }
  };

  return (
    <Modal
      title={t('favorites:modals.newCollectionTitle')}
      onClose={onClose}
      size="sm"
      footer={
        <button type="submit" form="new-collection-form" className={PRIMARY_ACTION}>
          {t('favorites:modals.create')}
        </button>
      }
    >
      <form id="new-collection-form" onSubmit={handleSubmit}>
        <label htmlFor="collection-name" className={FIELD_LABEL}>
          {t('favorites:modals.newCollectionName')}
        </label>
        <input
          id="collection-name"
          data-autofocus
          value={name}
          maxLength={MAX_NAME_LENGTH}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('favorites:modals.newCollectionPlaceholder')}
          className={FIELD}
        />
      </form>
    </Modal>
  );
};
