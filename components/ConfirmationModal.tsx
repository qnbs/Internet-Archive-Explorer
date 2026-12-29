import type React from 'react';
import { useId } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { PRIMARY_ACTION, SECONDARY_ACTION } from './ui/formStyles';
import { Modal } from './ui/Modal';

interface ConfirmationModalProps {
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmLabel?: string;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  title,
  message,
  onConfirm,
  onCancel,
  confirmLabel,
}) => {
  const { t } = useLanguage();
  const messageId = useId();

  return (
    <Modal
      title={title}
      onClose={onCancel}
      size="sm"
      isChoice
      isTextOnly
      describedBy={messageId}
      closeLabel={t('common:cancel')}
      footer={
        <>
          {/* Most of these questions are about deleting, so Enter must not say yes by itself. */}
          <button type="button" data-autofocus onClick={onCancel} className={SECONDARY_ACTION}>
            {t('common:cancel')}
          </button>
          <button type="button" onClick={onConfirm} className={PRIMARY_ACTION}>
            {confirmLabel || t('common:confirm')}
          </button>
        </>
      }
    >
      <p id={messageId} className="whitespace-pre-line text-ink [overflow-wrap:anywhere]">
        {message}
      </p>
    </Modal>
  );
};
