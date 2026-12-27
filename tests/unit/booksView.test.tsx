import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BookReaderModal } from '@/components/BookReaderModal';
import { AREA_GROUPS, BOTTOM_AREAS } from '@/components/navigation/areas';
import { ToastProvider } from '@/contexts/ToastContext';
import BooksView from '@/pages/BooksView';
import { searchArchive } from '@/services/archiveService';
import { activeViewAtom, isValidView, modalAtom } from '@/store/app';
import { worksetsAtom } from '@/store/scriptorium';
import { facetsAtom } from '@/store/search';
import { type ArchiveItemSummary, MediaType } from '@/types';
import { settingsSchema } from '@/types/backupSchemas';
import { BOOK_SHELVES, GUTENBERG } from '@/utils/shelves';

vi.mock('@/services/archiveService', () => ({
  searchArchive: vi.fn(),
}));
vi.mock('@/services/searchCache', () => ({
  buildSearchCacheKey: () => 'key',
  getCachedSearchEntry: async () => undefined,
  setCachedSearchResult: async () => undefined,
}));
vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    language: 'en',
    t: (key: string, values?: Record<string, string | number>) =>
      values?.title ? `${key} ${values.title}` : key,
  }),
}));

const makeBook = (identifier: string, title = identifier): ArchiveItemSummary => ({
  identifier,
  title,
  creator: 'Jane Austen',
  publicdate: '2020-01-01T00:00:00Z',
  year: '1813',
  mediatype: MediaType.Texts,
});

let store = createStore();
const renderWithProviders = (content: ReactNode) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <Provider store={store}>
        <ToastProvider>{content}</ToastProvider>
      </Provider>
    </QueryClientProvider>,
  );

describe('Books view, registries, and BookReaderModal (#128)', () => {
  beforeEach(() => {
    localStorage.clear();
    store = createStore();
    store.set(worksetsAtom, []);
    vi.stubGlobal('IntersectionObserver', undefined);
    vi.mocked(searchArchive).mockReset();
  });

  it('registers books across view allowlists, backup schema, and navigation without squeezing the bottom bar', () => {
    expect(isValidView('books')).toBe(true);
    expect(isValidView('scriptorium')).toBe(true);
    expect(settingsSchema.safeParse({ defaultView: 'books' }).success).toBe(true);
    expect(settingsSchema.safeParse({ defaultView: 'scriptorium' }).success).toBe(true);

    const allNavViews = AREA_GROUPS.flatMap((group) => group.areas.map((area) => area.view));
    expect(allNavViews).toContain('books');
    expect(allNavViews).toContain('scriptorium');
    expect(BOTTOM_AREAS).toHaveLength(5);
  });

  it('anchors every book shelf to mediatype:texts and a verified book collection', () => {
    expect(GUTENBERG.collection).toBe('gutenberg');
    expect(BOOK_SHELVES.length).toBeGreaterThanOrEqual(4);
    for (const shelf of BOOK_SHELVES) {
      expect(shelf.query).toContain('mediatype:texts');
      expect(shelf.query).toContain('collection:');
      expect(shelf.collection).toBeTruthy();
    }
  });

  it('renders the daily book and shelves without creating a workset, and routes Show all to texts', async () => {
    vi.mocked(searchArchive).mockResolvedValue({
      response: { numFound: 2, start: 0, docs: [makeBook('pride-1813', 'Pride and Prejudice')] },
    });

    renderWithProviders(<BooksView />);

    const openDaily = await screen.findByRole('button', { name: 'books:open' });
    fireEvent.click(openDaily);
    expect(store.get(modalAtom)).toMatchObject({
      type: 'itemDetail',
      item: { identifier: 'pride-1813' },
    });
    expect(store.get(worksetsAtom)).toEqual([]);

    const showAllButtons = await screen.findAllByRole('button', {
      name: 'common:shelf.showAllCount',
    });
    fireEvent.click(showAllButtons[0]);
    expect(store.get(facetsAtom).collection).toBe('gutenberg');
    expect(store.get(facetsAtom).mediaType.has(MediaType.Texts)).toBe(true);
    expect(store.get(facetsAtom).language).toBeUndefined();
    expect(store.get(activeViewAtom)).toBe('explore');

    // German-language discoveries shelf preserves its language restriction in "Show all"
    fireEvent.click(showAllButtons[showAllButtons.length - 1]);
    expect(store.get(facetsAtom).collection).toBe('europeanlibraries');
    expect(store.get(facetsAtom).mediaType.has(MediaType.Texts)).toBe(true);
    expect(store.get(facetsAtom).language).toBe('German');
  });

  it('localizes the BookReaderModal iframe title and provides a safe direct link to archive.org', () => {
    renderWithProviders(
      <BookReaderModal item={makeBook('book/id 1', 'The Origin of Species')} onClose={vi.fn()} />,
    );

    const iframe = screen.getByTitle('modals:bookReader.frame The Origin of Species');
    expect(iframe.getAttribute('src')).toBe('https://archive.org/embed/book%2Fid%201');

    const originalLink = screen.getByRole('link', { name: 'modals:bookReader.openOriginal' });
    expect(originalLink.getAttribute('href')).toBe('https://archive.org/details/book%2Fid%201');
    expect(originalLink.getAttribute('rel')).toContain('noopener');
  });
});
