import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BookReaderModal } from '@/components/BookReaderModal';
import { AddToScriptoriumModal } from '@/components/books/AddToScriptoriumModal';
import { AREA_GROUPS, BOTTOM_AREAS } from '@/components/navigation/areas';
import { ToastProvider } from '@/contexts/ToastContext';
import BooksView from '@/pages/BooksView';
import { getItemMetadata, getItemPlainText, searchArchive } from '@/services/archiveService';
import { activeViewAtom, isValidView, modalAtom } from '@/store/app';
import { selectedDocumentIdAtom, selectedWorksetIdAtom, worksetsAtom } from '@/store/scriptorium';
import { facetsAtom } from '@/store/search';
import { type ArchiveItemSummary, type ArchiveMetadata, MediaType } from '@/types';
import { settingsSchema } from '@/types/backupSchemas';
import { hasLoosePictures, isTextOnly } from '@/utils/bookAvailability';
import { BOOK_SHELVES, GUTENBERG } from '@/utils/shelves';

vi.mock('@/services/archiveService', () => ({
  searchArchive: vi.fn(),
  getItemMetadata: vi.fn(),
  getItemPlainText: vi.fn(),
}));
vi.mock('@/services/searchCache', () => ({
  buildSearchCacheKey: () => 'key',
  getCachedSearchEntry: async () => undefined,
  setCachedSearchResult: async () => undefined,
}));
vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    language: 'en',
    t: (key: string, values?: Record<string, string | number>) => {
      if (values?.title) return `${key} ${values.title}`;
      if (values?.workset) return `${key} ${values.workset}`;
      if (values?.file) return `${key} ${values.file}`;
      return key;
    },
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

const makeMetadata = (identifier: string): ArchiveMetadata => ({
  metadata: {
    ...makeBook(identifier, 'Pride and Prejudice'),
  },
  files: [{ name: `${identifier}_djvu.txt`, source: 'derivative', format: 'DjVuTXT' }],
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

describe('Books view, filters, BookReaderModal, and Scriptorium handoff (#128)', () => {
  beforeEach(() => {
    localStorage.clear();
    store = createStore();
    store.set(worksetsAtom, []);
    vi.stubGlobal('IntersectionObserver', undefined);
    vi.mocked(searchArchive).mockReset();
    vi.mocked(getItemMetadata).mockReset();
    vi.mocked(getItemPlainText).mockReset();
    vi.mocked(getItemMetadata).mockReset();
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

    fireEvent.click(showAllButtons[showAllButtons.length - 1]);
    expect(store.get(facetsAtom).collection).toBe('europeanlibraries');
    expect(store.get(facetsAtom).mediaType.has(MediaType.Texts)).toBe(true);
    expect(store.get(facetsAtom).language).toBe('German');
  });

  it('filters books by language and year range and clears year inputs on reset', async () => {
    vi.mocked(searchArchive).mockResolvedValue({
      response: {
        numFound: 1,
        start: 0,
        docs: [makeBook('faust-1808', 'Faust'), makeBook('faust-1808', 'Faust duplicate')],
      },
    });

    renderWithProviders(<BooksView />);
    await screen.findByRole('button', { name: 'books:open' });

    fireEvent.click(screen.getByLabelText('searchPopover:language'));
    fireEvent.click(screen.getByRole('button', { name: /^German\b/ }));
    const fromInput = screen.getByLabelText('searchPopover:from') as HTMLInputElement;
    const toInput = screen.getByLabelText('searchPopover:to') as HTMLInputElement;
    fireEvent.change(fromInput, { target: { value: '1800' } });
    fireEvent.blur(fromInput);
    fireEvent.change(toInput, { target: { value: '1900' } });
    fireEvent.blur(toInput);

    await waitFor(() => {
      expect(
        vi
          .mocked(searchArchive)
          .mock.calls.some(
            ([q]) =>
              q.includes('mediatype:texts') &&
              q.includes('language:("German" OR "de" OR "deu" OR "ger" OR "Deutsch")') &&
              q.includes('year:[1800 TO 1900]'),
          ),
      ).toBe(true);
    });

    // Deduplicated filtered results are shown instead of the daily pick
    expect(await screen.findByText('Faust')).toBeTruthy();
    expect(screen.queryByText('Faust duplicate')).toBeNull();

    // Reset returns to the daily book and shelves and clears committed year inputs
    fireEvent.click(screen.getByRole('button', { name: 'books:filters.reset' }));
    expect(await screen.findByRole('button', { name: 'books:open' })).toBeTruthy();
    expect((screen.getByLabelText('searchPopover:from') as HTMLInputElement).value).toBe('');
    expect((screen.getByLabelText('searchPopover:to') as HTMLInputElement).value).toBe('');
  });

  it('localizes the BookReaderModal iframe title and provides archive.org fallback + Scriptorium handoff', () => {
    renderWithProviders(
      <BookReaderModal item={makeBook('book/id 1', 'The Origin of Species')} onClose={vi.fn()} />,
    );

    const iframe = screen.getByTitle('modals:bookReader.frame The Origin of Species');
    expect(iframe.getAttribute('src')).toBe('https://archive.org/embed/book%2Fid%201');

    const originalLink = screen.getByRole('link', { name: 'modals:bookReader.openOriginal' });
    expect(originalLink.getAttribute('href')).toBe('https://archive.org/details/book%2Fid%201');
    expect(originalLink.getAttribute('rel')).toContain('noopener');

    fireEvent.click(screen.getByRole('button', { name: 'books:handoff.action' }));
    expect(store.get(modalAtom)).toMatchObject({
      type: 'addToScriptorium',
      item: { identifier: 'book/id 1' },
    });
  });

  it('shows the text itself if a book has no scanned pages, because the reader of the archive stays empty', async () => {
    const files = ['24176-8.txt', '24176-8.zip', 'pg24176.epub', '__ia_thumb.jpg'];
    const { metadata } = makeMetadata('gunten');
    vi.mocked(getItemMetadata).mockResolvedValue({
      metadata: { ...metadata, language: 'ger' },
      files: files.map((name) => ({ name, source: 'original', format: 'Unknown' })),
    });
    vi.mocked(getItemPlainText)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue('Man lernt hier sehr wenig');
    renderWithProviders(<BookReaderModal item={makeBook('gunten')} onClose={vi.fn()} />);

    fireEvent.click(await screen.findByRole('button', { name: 'common:retry' }));
    // The voice that reads it aloud goes by the language.
    expect((await screen.findByText('Man lernt hier sehr wenig')).lang).toBe('de');
    expect(screen.getByLabelText('scriptorium:reader.searchDocument')).toBeTruthy();
    expect(document.querySelector('iframe')).toBeNull();
    expect(screen.queryByRole('button', { name: 'modals:bookReader.toPictures' })).toBeNull();
  });

  it('leaves a book to the archive if its record says that it can only be borrowed', async () => {
    const { metadata } = makeMetadata('lent');
    vi.mocked(getItemMetadata).mockResolvedValue({
      metadata: { ...metadata, 'access-restricted-item': 'true' },
      files: [{ name: 'lent.txt', source: 'original', format: 'Text' }],
    });
    renderWithProviders(
      <BookReaderModal item={makeBook('lent')} isRestricted={false} onClose={vi.fn()} />,
    );
    expect(await screen.findByText('modals:bookReader.restrictedHint')).toBeTruthy();
    expect(document.querySelector('iframe')).toBeTruthy();
    expect(getItemPlainText).not.toHaveBeenCalled();
  });

  it('goes only by files that everybody may open', () => {
    const file = (name: string, isPrivate = false) => ({
      name,
      source: 'original',
      format: 'Unknown',
      private: isPrivate,
    });
    expect(isTextOnly([file('book.txt'), file('book_djvu.txt', true)])).toBe(true);
    expect(isTextOnly([file('book.txt', true)])).toBe(false);
    expect(hasLoosePictures([file('book.txt'), file('i_001.png', true)])).toBe(false);
  });

  it('still leads to the pictures that lie next to such a text', async () => {
    vi.mocked(getItemMetadata).mockResolvedValue({
      ...makeMetadata('leech'),
      files: ['46349-8.txt', '46349-h/images/i_001.png'].map((name) => ({
        name,
        source: 'original',
        format: 'Unknown',
      })),
    });
    vi.mocked(getItemPlainText).mockResolvedValue('Pictures of life');
    renderWithProviders(<BookReaderModal item={makeBook('leech')} onClose={vi.fn()} />);

    const search = await screen.findByLabelText('scriptorium:reader.searchDocument');
    fireEvent.change(search, { target: { value: 'life' } });
    fireEvent.click(screen.getByRole('button', { name: 'modals:bookReader.toPictures' }));
    const pictures = document.querySelector('iframe');
    expect(pictures?.closest('.invisible')).toBeNull();
    expect(search.closest('.invisible')).toBeTruthy();

    // Both keep their place while the other one is shown.
    fireEvent.click(screen.getByRole('button', { name: 'modals:bookReader.toText' }));
    expect(search.closest('.invisible')).toBeNull();
    expect((search as HTMLInputElement).value).toBe('life');
    expect(document.querySelector('iframe')).toBe(pictures);
  });

  it.each(['gunten_scandata.xml', 'gunten_jp2.zip', 'gunten.pdf', 'gunten_djvu.txt'])(
    'keeps the reader of the archive for a book with %s',
    async (name) => {
      vi.mocked(getItemMetadata).mockResolvedValue({
        ...makeMetadata('gunten'),
        files: ['notes.txt', name].map((file) => ({
          name: file,
          source: 'original',
          format: 'Unknown',
        })),
      });
      renderWithProviders(<BookReaderModal item={makeBook('gunten')} onClose={vi.fn()} />);
      await waitFor(() => expect(getItemMetadata).toHaveBeenCalled());
      expect(document.querySelector('iframe')).toBeTruthy();
      expect(getItemPlainText).not.toHaveBeenCalled();
    },
  );

  it('adds a book explicitly to a new workset, blocks duplicates, and preserves state on cancel and storage failure', async () => {
    const book = makeBook('pride-1813', 'Pride and Prejudice');
    const onClose = vi.fn();

    // Cancel leaves worksets untouched
    const firstRender = renderWithProviders(
      <AddToScriptoriumModal
        item={book}
        initialMetadata={makeMetadata('pride-1813')}
        onClose={onClose}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'common:cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(store.get(worksetsAtom)).toEqual([]);
    firstRender.unmount();

    // Storage failure leaves existing worksets intact and reports an alert instead of success
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    const failRender = renderWithProviders(
      <AddToScriptoriumModal
        item={book}
        initialMetadata={makeMetadata('pride-1813')}
        onClose={onClose}
      />,
    );
    fireEvent.change(screen.getByLabelText('books:handoff.newWorksetLabel'), {
      target: { value: 'Will Fail' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'books:handoff.confirm' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(store.get(worksetsAtom)).toEqual([]);
    setItemSpy.mockRestore();
    failRender.unmount();

    // Creating a new workset adds the book and offers opening Scriptorium directly
    const secondRender = renderWithProviders(
      <AddToScriptoriumModal
        item={book}
        initialMetadata={makeMetadata('pride-1813')}
        onClose={onClose}
      />,
    );
    expect(
      screen.getByText('books:handoff.status.plainTextReady pride-1813_djvu.txt'),
    ).toBeTruthy();
    fireEvent.change(screen.getByLabelText('books:handoff.newWorksetLabel'), {
      target: { value: 'Austen Study' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'books:handoff.confirm' }));

    const openScriptoriumBtn = await screen.findByRole('button', {
      name: 'books:handoff.openScriptorium',
    });
    const savedWorksets = store.get(worksetsAtom);
    expect(savedWorksets).toHaveLength(1);
    expect(savedWorksets[0].name).toBe('Austen Study');
    expect(savedWorksets[0].documents.map((d) => d.identifier)).toEqual(['pride-1813']);

    fireEvent.click(openScriptoriumBtn);
    expect(store.get(activeViewAtom)).toBe('scriptorium');
    expect(store.get(selectedWorksetIdAtom)).toBe(savedWorksets[0].id);
    expect(store.get(selectedDocumentIdAtom)).toBe('pride-1813');
    secondRender.unmount();

    // Reopening the dialog for the same book detects duplicate in the existing workset
    renderWithProviders(
      <AddToScriptoriumModal
        item={book}
        initialMetadata={makeMetadata('pride-1813')}
        onClose={onClose}
      />,
    );
    expect(screen.getByText('books:handoff.duplicateNote')).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'books:handoff.confirm' }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });
});
