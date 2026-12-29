import { QueryClient } from '@tanstack/react-query';
import { ArchiveServiceError } from '@/services/archiveService';

function queryRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) return false;
  // `archiveService` has tried again already. Doing it here too would multiply the requests.
  if (error instanceof ArchiveServiceError) return false;
  return true;
}

/** The one store for answers of the archive. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 10, // 10 min baseline cache window
      gcTime: 1000 * 60 * 60 * 4, // keep inactive query data for 4h
      retry: queryRetry,
      // Without a connection a request has to fail. A paused one looks like an empty answer, and
      // what the app has stored would never be shown.
      networkMode: 'always',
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
