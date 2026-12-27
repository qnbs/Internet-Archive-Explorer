import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { getDefaultStore } from 'jotai';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import './styles/fonts.css';
import './styles/tokens.css';
import './index.css';
import { completeOpenRouterSignIn } from '@/services/ai/openrouter/completeSignIn';
import { takeOpenRouterReturn } from '@/services/ai/openrouter/signIn';
import { ArchiveServiceError } from '@/services/archiveService';
import { cleanupExpiredSearchResults } from '@/services/searchCache';
import { languageAtom, loadTranslations } from '@/store/i18n';
import { hydratePersistStorage } from '@/store/persistStorage';
import { logger } from '@/utils/logger';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';

function queryRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) return false;
  if (error instanceof ArchiveServiceError && error.retryable === false) return false;
  return true;
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 10, // 10 min baseline cache window
      gcTime: 1000 * 60 * 60 * 4, // keep inactive query data for 4h
      retry: queryRetry,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  },
});

const iaQueryDefaults = {
  staleTime: 1000 * 60 * 30, // IA content changes slowly; favor cache reuse
  gcTime: 1000 * 60 * 60 * 12, // preserve browsing context for long sessions
  retry: 0, // service layer (fetchWithRetry) already handles retries; avoid request multiplication
} as const;

queryClient.setQueryDefaults(['archivalItems'], iaQueryDefaults);
queryClient.setQueryDefaults(['booksSearch'], iaQueryDefaults);
queryClient.setQueryDefaults(['scriptoriumSearch'], iaQueryDefaults);
queryClient.setQueryDefaults(['infiniteArchive'], iaQueryDefaults);
queryClient.setQueryDefaults(['explorerSearch'], iaQueryDefaults);
queryClient.setQueryDefaults(['metadata'], iaQueryDefaults);
queryClient.setQueryDefaults(['plaintext'], iaQueryDefaults);
queryClient.setQueryDefaults(['uploaderUploads'], iaQueryDefaults);
queryClient.setQueryDefaults(['uploaderStats'], iaQueryDefaults);

let openRouterReturn = takeOpenRouterReturn();
const router = createBrowserRouter(
  [
    {
      path: '/',
      element: (
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      ),
    },
  ],
  {
    basename: import.meta.env.BASE_URL,
  },
);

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
  root.render(
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </React.StrictMode>,
  );
}

void bootstrap();
