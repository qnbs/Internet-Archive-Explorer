import type React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { EmptyState } from './EmptyState';
import { SECONDARY_ACTION } from './formStyles';

interface LoadFailedProps {
  message: string;
  /** While another try is running, the button stays, so that the focus stays too. */
  isRetrying?: boolean;
  isCompact?: boolean;
  onRetry?: () => void;
}

/** Says what could not be loaded, and offers another try. */
export const LoadFailed: React.FC<LoadFailedProps> = ({
  message,
  isRetrying,
  isCompact,
  onRetry,
}) => {
  const { t } = useLanguage();
  return (
    <EmptyState isError isCompact={isCompact} title={t('common:loadFailed')} text={message}>
      {onRetry && (
        <button
          type="button"
          onClick={isRetrying ? undefined : onRetry}
          aria-disabled={isRetrying}
          className={`${SECONDARY_ACTION} aria-disabled:opacity-50`}
        >
          {t('common:retry')}
        </button>
      )}
    </EmptyState>
  );
};
