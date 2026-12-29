import { QueryClientProvider } from '@tanstack/react-query';
import { getDefaultStore } from 'jotai';
import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/fonts.css';
import './styles/tokens.css';
import './index.css';
import { completeOpenRouterSignIn } from '@/services/ai/openrouter/completeSignIn';
import { takeOpenRouterReturn } from '@/services/ai/openrouter/signIn';
import { queryClient } from '@/services/queryClient';
import { cleanupExpiredSearchResults } from '@/services/searchCache';
import { startAppHistory } from '@/store/appHistory';
import { languageAtom, loadTranslations } from '@/store/i18n';
import { hydratePersistStorage } from '@/store/persistStorage';
import { logger } from '@/utils/logger';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';

let openRouterReturn = takeOpenRouterReturn();

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

const root = ReactDOM.createRoot(rootElement);

async function bootstrap(): Promise<void> {
  try {
    await hydratePersistStorage();
  } catch (error) {
    logger.error('[Persist] hydrate failed on startup', error);
  }
  // The start picture stays until the texts are there, so no button is ever without a name.
  await loadTranslations(getDefaultStore().get(languageAtom)).catch((error) => {
    logger.error('[i18n] texts could not be loaded on startup', error);
  });
  cleanupExpiredSearchResults().catch(() => undefined);
  const pendingSignIn = openRouterReturn;
  openRouterReturn = undefined;
  if (pendingSignIn) void completeOpenRouterSignIn(pendingSignIn, queryClient);
  startAppHistory(getDefaultStore());
  root.render(
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </QueryClientProvider>
    </React.StrictMode>,
  );
}

void bootstrap();
