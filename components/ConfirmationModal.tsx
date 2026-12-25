import type React from 'react';
import { useId } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { SECONDARY_ACTION } from './ui/formStyles';
import { Modal } from './ui/Modal';

interface ConfirmationModalProps {
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmLabel?: string;
  confirmClass?: string;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  title,
  message,
  onConfirm,
  onCancel,
  confirmLabel,
  confirmClass,
}) => {
  const { t } = useLanguage();
  const messageId = useId();

  return (
    <Modal
      title={title}
      onClose={onCancel}
      size="sm"
      describedBy={messageId}
      closeLabel={t('common:cancel')}
      footer={
        <>
          <button type="button" onClick={onCancel} className={SECONDARY_ACTION}>
            {t('common:cancel')}
          </button>
          <button
            type="button"
            data-autofocus
            onClick={onConfirm}
            className={`min-h-11 rounded-lg px-4 py-2 font-semibold text-white transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-gray-800 ${confirmClass || 'bg-red-600 hover:bg-red-700 focus:ring-red-500'}`}
          >
            {confirmLabel || t('common:confirm')}
          </button>
        </>
      }
    >
      <p id={messageId} className="break-words text-gray-700 dark:text-gray-300">
        {message}
      </p>
    </Modal>
  );
};
