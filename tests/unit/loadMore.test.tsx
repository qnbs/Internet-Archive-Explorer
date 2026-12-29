import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ResultsGrid } from '@/components/ResultsGrid';
import { UploaderFavorites } from '@/components/uploader/UploaderFavorites';
import { UploaderPostsTab } from '@/components/uploader/UploaderPostsTab';
import { ToastProvider } from '@/contexts/ToastContext';
import { useExplorerSearch } from '@/hooks/useExplorerSearch';
import { useUploaderUploads } from '@/hooks/useUploaderUploads';
import { searchArchive } from '@/services/archiveService';
import { MediaType, type Profile } from '@/types';

vi.mock('@/services/archiveService', () => ({ searchArchive: vi.fn() }));
vi.mock('@/services/searchCache', () => ({
  buildSearchCacheKey: () => 'key',
  getCachedSearchEntry: async () => undefined,
  setCachedSearchResult: async () => undefined,
}));
vi.mock('@/hooks/useLanguage', () => {
  const t = (key: string) => key;
  return { useLanguage: () => ({ language: 'en', t }) };
});

const SearchList = () => {
  const { handleRetry, ...search } = useExplorerSearch();
  return <ResultsGrid ariaLabel="list" {...search} onRetry={handleRetry} />;
};

const profile: Profile = { name: 'Rick', searchIdentifier: 'rick', type: 'uploader' };
const UploadList = () => {
  const list = useUploaderUploads(profile, {
    media: 'all',
    sort: 'downloads',
    sortDirection: 'desc',
  });
  return <ResultsGrid ariaLabel="list" {...list} />;
};

const FavoriteList = () => <UploaderFavorites profile={profile} />;
const PostList = () => <UploaderPostsTab profile={profile} />;

/** Everything is on the screen. As in a browser, the report comes a moment later. */
class VisibleObserver {
  constructor(private readonly onChange: (entries: { isIntersecting: boolean }[]) => void) {}
  observe() {
    queueMicrotask(() => act(() => this.onChange([{ isIntersecting: true }])));
  }
  disconnect() {
    // Nothing is observed.
  }
}

const requestsForPage = (page: number) =>
  vi.mocked(searchArchive).mock.calls.filter(([, number]) => number === page).length;

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', VisibleObserver);
  vi.mocked(searchArchive)
    .mockReset()
    .mockImplementation(async (_query, page) => {
      if (page !== 1) throw new Error('No connection');
      const docs = [
        { identifier: 'a', title: 'Detour', publicdate: '', mediatype: MediaType.Movies },
      ];
      return { response: { numFound: 90, start: 0, docs } };
    });
});

describe.each([
  ['search results', SearchList],
  ['uploads', UploadList],
  ['favorites', FavoriteList],
  ['posts', PostList],
])('a long list of %s', (_name, List) => {
  it('keeps what is loaded when more cannot be loaded, and asks again only on request', async () => {
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <Provider store={createStore()}>
          <ToastProvider>
            <List />
          </ToastProvider>
        </Provider>
      </QueryClientProvider>,
    );
    const retry = await screen.findByRole('button', { name: 'common:retry' });
    expect(screen.getByText('Detour')).toBeTruthy();
    expect(requestsForPage(2)).toBe(1);

    fireEvent.click(retry);
    expect(retry.isConnected).toBe(true);
    await waitFor(() => expect(requestsForPage(2)).toBe(2));
    expect(requestsForPage(1)).toBe(1);
  });
});
