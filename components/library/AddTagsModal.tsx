import { useSetAtom } from 'jotai';
import type React from 'react';
import { useState } from 'react';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import { addTagsToItemsAtom } from '@/store/favorites';
import { FIELD, FIELD_LABEL, PRIMARY_ACTION } from '../ui/formStyles';
import { Modal } from '../ui/Modal';

interface AddTagsModalProps {
  itemIds: string[];
  onClose: () => void;
}

export const AddTagsModal: React.FC<AddTagsModalProps> = ({ itemIds, onClose }) => {
  const { t } = useLanguage();
  const addTagsToItems = useSetAtom(addTagsToItemsAtom);
  const { addToast } = useToast();
  const [tagsInput, setTagsInput] = useState('');

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const tags = tagsInput
      .split(',')
      .map((tag: string) => tag.trim())
      .filter(Boolean);

    if (tags.length > 0) {
      addTagsToItems({ itemIds, tags });
      addToast(t('favorites:bulkActions.tagsAdded'), 'success');
      onClose();
    }
  };

  return (
    <Modal
      title={t('favorites:bulkActions.addTags')}
      onClose={onClose}
      size="sm"
      footer={
        <button type="submit" form="add-tags-form" className={PRIMARY_ACTION}>
          {t('favorites:bulkActions.addTags')}
        </button>
      }
    >
      <form id="add-tags-form" onSubmit={handleSubmit}>
        <label htmlFor="tags-input" className={FIELD_LABEL}>
          {t('favorites:bulkActions.addTagsPrompt')}
        </label>
        <input
          id="tags-input"
          data-autofocus
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          placeholder={t('favorites:bulkActions.addTagsPlaceholder')}
          className={FIELD}
        />
      </form>
    </Modal>
  );
};
