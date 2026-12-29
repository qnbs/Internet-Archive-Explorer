import React, { ErrorInfo, ReactNode } from 'react';
import { ErrorBoundaryFallback } from '@/components/ErrorBoundaryFallback';
import { clearIndexedDbPersistStore, PERSIST_INDEXEDDB_KEYS } from '@/store/persistStorage';
import { reloadPage } from '@/utils/leavePage';
import { logger } from '@/utils/logger';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logger.error(
      'Uncaught error in ErrorBoundary',
      error,
      'Component stack:',
      errorInfo.componentStack,
    );
  }

  /** React keeps a failed file as failed, so only loading the page again helps. */
  private handleRetry = () => reloadPage();

  private handleHardReset = (): void => {
    Object.keys(localStorage).forEach((key) => {
      if (
        key.startsWith('app-') ||
        key.startsWith('scriptorium-') ||
        key.startsWith('ai-archive-') ||
        key.includes('jotai') ||
        key === 'download-queue-v1'
      ) {
        localStorage.removeItem(key);
      }
    });
    for (const key of PERSIST_INDEXEDDB_KEYS) {
      localStorage.removeItem(key);
    }
    void clearIndexedDbPersistStore().finally(() => {
      sessionStorage.clear();
      reloadPage();
    });
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <ErrorBoundaryFallback
          error={this.state.error}
          onRetry={this.handleRetry}
          onHardReset={this.handleHardReset}
        />
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
