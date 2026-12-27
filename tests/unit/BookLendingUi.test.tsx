import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import type React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { BookLendingPanel, BooksLendingLinks } from '@/components/books/BookLending';
import { useItemDetail } from '@/hooks/useItemDetail';
import { getItemMetadata, getItemPlainText } from '@/services/archiveService';
import { defaultSettings, settingsAtom } from '@/store/settings';
import { type ArchiveItemSummary, type ArchiveMetadata, MediaType } from '@/types';
import {
  ARCHIVE_LENDING_HELP_URL,
  OPEN_LIBRARY_LOANS_URL,
  resolveBookLendingInfo,
} from '@/utils/bookLending';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en', t: (key: string) => key }),
}));

vi.mock('@/services/archiveService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/archiveService')>();
  return {
    ...actual,
    getItemMetadata: vi.fn(),
    getItemPlainText: vi.fn(),
  };
});

const baseBook: ArchiveItemSummary = {
  identifier: 'sample_lending_book_01',
  title: 'Sample Lending Book',
  publicdate: '2021-01-01T00:00:00Z',
  mediatype: MediaType.Texts,
  'access-restricted-item': 'true',
};

const baseMetadata: ArchiveMetadata = {
  metadata: {
    identifier: 'sample_lending_book_01',
    title: 'Sample Lending Book',
    publicdate: '2021-01-01T00:00:00Z',
    mediatype: MediaType.Texts,
    collection: ['inlibrary', 'internetarchivebooks'],
    openlibrary_edition: 'OL1234567M',
    'access-restricted-item': 'true',
  },
  files: [
    { name: 'sample_djvu.txt', source: 'derivative', format: 'DjVuTXT' },
    { name: 'sample_encrypted.pdf', source: 'derivative', format: 'LCP Encrypted PDF' },
  ],
};

describe('BookLending UI and useItemDetail restricted AI guard (#143)', () => {
  it('renders official provider links with noopener noreferrer in BooksLendingLinks and BookLendingPanel', () => {
    const info = resolveBookLendingInfo(baseBook, baseMetadata);
    render(
      <>
        <BooksLendingLinks />
        <BookLendingPanel lending={info} onRefreshMetadata={vi.fn()} />
      </>,
    );

    const panel = screen.getByRole('region', { name: 'books:lending.panelHeading' });
    expect(panel).toBeTruthy();
    expect(
      screen.getByRole('heading', { level: 3, name: 'books:lending.panelHeading' }),
    ).toBeTruthy();

    const archiveLink = screen.getByRole('link', { name: 'books:lending.checkOnArchive' });
    expect(archiveLink.getAttribute('href')).toBe(
      'https://archive.org/details/sample_lending_book_01',
    );
    expect(archiveLink.getAttribute('rel')).toBe('noopener noreferrer');

    const olLink = screen.getByRole('link', { name: 'books:lending.openLibraryEdition' });
    expect(olLink.getAttribute('href')).toBe('https://openlibrary.org/books/OL1234567M');
    expect(olLink.getAttribute('rel')).toBe('noopener noreferrer');

    const loansLinks = screen.getAllByRole('link', { name: 'books:lending.myLoans' });
    expect(loansLinks.every((a) => a.getAttribute('href') === OPEN_LIBRARY_LOANS_URL)).toBe(true);

    const helpLinks = screen.getAllByRole('link', { name: 'books:lending.officialHelp' });
    expect(helpLinks.every((a) => a.getAttribute('href') === ARCHIVE_LENDING_HELP_URL)).toBe(true);
  });

  it('never fetches plain text when AI tab is selected before delayed restricted metadata arrives', async () => {
    let resolveMetadata: (value: ArchiveMetadata) => void = () => undefined;
    vi.mocked(getItemMetadata).mockReturnValueOnce(
      new Promise<ArchiveMetadata>((resolve) => {
        resolveMetadata = resolve;
      }),
    );
    vi.mocked(getItemPlainText).mockResolvedValue('should never be requested');

    const store = createStore();
    store.set(settingsAtom, { ...defaultSettings, enableAiFeatures: true });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <Provider store={store}>{children}</Provider>
      </QueryClientProvider>
    );

    const summaryWithoutFlag: ArchiveItemSummary = {
      identifier: 'sample_lending_book_01',
      title: 'Delayed Restriction Flag',
      publicdate: '2021-01-01',
      mediatype: MediaType.Texts,
    };

    const { result } = renderHook(() => useItemDetail(summaryWithoutFlag), { wrapper });
    act(() => {
      result.current.setActiveTab('ai');
    });
    expect(result.current.activeTab).toBe('ai');
    expect(getItemPlainText).not.toHaveBeenCalled();

    await act(async () => {
      resolveMetadata(baseMetadata);
    });
    await waitFor(() => expect(result.current.metadata).not.toBeNull());

    expect(result.current.isRestricted).toBe(true);
    expect(result.current.plainText).toBeNull();
    expect(getItemPlainText).not.toHaveBeenCalled();
  });

  it('falls back to description tab for partial stored settings, surfaces failed forced refresh, and clears the error on retry', async () => {
    const unlockedMetadata: ArchiveMetadata = {
      ...baseMetadata,
      metadata: { ...baseMetadata.metadata, 'access-restricted-item': 'false' },
    };
    vi.mocked(getItemMetadata).mockReset();
    vi.mocked(getItemMetadata)
      .mockResolvedValueOnce(baseMetadata)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(unlockedMetadata);

    const store = createStore();
    store.set(settingsAtom, { enableAiFeatures: true } as typeof defaultSettings);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <Provider store={store}>{children}</Provider>
      </QueryClientProvider>
    );

    const { result } = renderHook(() => useItemDetail(baseBook), { wrapper });
    expect(result.current.activeTab).toBe('description');
    await waitFor(() => expect(result.current.metadata).not.toBeNull());

    await act(async () => {
      await result.current.refreshMetadata();
    });

    expect(getItemMetadata).toHaveBeenCalledTimes(2);
    expect(getItemMetadata).toHaveBeenLastCalledWith(baseBook.identifier, { forceRefresh: true });
    expect(result.current.error).toBeTruthy();

    await act(async () => {
      await result.current.fetchMetadata();
    });

    expect(getItemMetadata).toHaveBeenCalledTimes(3);
    expect(getItemMetadata).toHaveBeenLastCalledWith(baseBook.identifier, { forceRefresh: true });
    expect(result.current.error).toBeNull();
    expect(result.current.isRestricted).toBe(false);
  });
});
