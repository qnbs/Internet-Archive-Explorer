import React, { ErrorInfo, ReactNode } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { PRIMARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { reloadPage } from '@/utils/leavePage';
import { logger } from '@/utils/logger';

/** React keeps a failed file as failed, so only loading the page again helps. */
const HubErrorFallback: React.FC = () => {
  const { t } = useLanguage();
  const isOnline = useOnlineStatus();
  return (
    <EmptyState
      isError
      title={t(isOnline ? 'common:hubError.title' : 'common:hubError.offlineTitle')}
      text={t(isOnline ? 'common:hubError.description' : 'common:hubError.offline')}
    >
      <button type="button" onClick={reloadPage} className={PRIMARY_ACTION}>
        {t('common:hubError.retry')}
      </button>
    </EmptyState>
  );
};

interface Props {
  children?: ReactNode;
  /** Instead of the message in the place of the area. */
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
}

/** Inline recovery for lazy-loaded hub views — avoids full-app crash screen. */
class HubErrorBoundary extends React.Component<Props, State> {
  public state: State = { hasError: false };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logger.error('Hub view error', error, errorInfo.componentStack);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback ?? <HubErrorFallback />;
    }
    return this.props.children;
  }
}

export default HubErrorBoundary;
