import type React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { EmptyState } from './ui/EmptyState';
import { PRIMARY_ACTION, SECONDARY_ACTION } from './ui/formStyles';

interface ErrorBoundaryFallbackProps {
  error: Error | null;
  onRetry: () => void;
  onHardReset: () => void;
}

/** Stands in for the whole app when it cannot go on. */
export const ErrorBoundaryFallback: React.FC<ErrorBoundaryFallbackProps> = ({
  error,
  onRetry,
  onHardReset,
}) => {
  const { t } = useLanguage();
  const askToReset = () => {
    if (window.confirm(t('common:errorBoundary.resetConfirm'))) onHardReset();
  };

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-page text-ink">
      <EmptyState
        isError
        isPage
        title={t('common:errorBoundary.title')}
        text={t('common:errorBoundary.description')}
      >
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" onClick={onRetry} className={PRIMARY_ACTION}>
            {t('common:errorBoundary.retry')}
          </button>
          <button type="button" onClick={askToReset} className={SECONDARY_ACTION}>
            {t('common:errorBoundary.reset')}
          </button>
        </div>
      </EmptyState>
      {error && (
        <details className="mx-auto max-w-2xl px-4 pb-10">
          <summary className="min-h-11 cursor-pointer content-center font-semibold">
            {t('common:errorBoundary.details')}
          </summary>
          <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded bg-raised p-3 text-sm">
            {error.stack || String(error)}
          </pre>
        </details>
      )}
    </div>
  );
};
