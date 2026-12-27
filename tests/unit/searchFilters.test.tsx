import { fireEvent, render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ResultsGrid } from '@/components/ResultsGrid';
import { ActiveFilters } from '@/components/search/ActiveFilters';
import { FilterPanel } from '@/components/search/FilterPanel';
import { ResultsHeader } from '@/components/search/ResultsHeader';
import { ToastProvider } from '@/contexts/ToastContext';
import { activeViewAtom } from '@/store/app';
import { libraryItemIdentifiersAtom } from '@/store/favorites';
import {
  activeFilterCountAtom,
  defaultFacets,
  facetsAtom,
  isBrowsingAllAtom,
} from '@/store/search';
import { MediaType } from '@/types';

vi.mock('@/hooks/useLanguage', () => {
  const t = (key: string, values?: { name?: string }) => (values?.name ? values.name : key);
  return { useLanguage: () => ({ language: 'de', t }) };
});

let store = createStore();
const show = (content: React.ReactNode) =>
  render(
    <Provider store={store}>
      <ToastProvider>{content}</ToastProvider>
    </Provider>,
  );

beforeEach(() => {
  store = createStore();
  store.set(facetsAtom, defaultFacets);
});

describe('FilterPanel', () => {
  it('sets kind, years, language and availability', () => {
    show(<FilterPanel onClose={vi.fn()} />);
    fireEvent.click(screen.getByLabelText('itemCard:kinds.film'));
    const from = screen.getByLabelText('searchPopover:from');
    fireEvent.change(from, { target: { value: '1902' } });
    fireEvent.keyDown(from, { key: 'Enter' });
    const collection = screen.getByLabelText('searchPopover:collection');
    fireEvent.change(collection, { target: { value: ' prelinger ' } });
    expect(store.get(facetsAtom).collection).toBeUndefined();
    fireEvent.blur(collection);
    fireEvent.click(screen.getByLabelText('searchPopover:language'));
    fireEvent.click(screen.getByRole('button', { name: 'Deutsch' }));
    fireEvent.click(screen.getByLabelText('searchPopover:availabilities.free'));
    expect(store.get(facetsAtom)).toMatchObject({
      mediaType: new Set([MediaType.Movies]),
      yearStart: 1902,
      language: 'German',
      availability: 'free',
      collection: 'prelinger',
    });
    expect(store.get(activeFilterCountAtom)).toBe(5);
    expect(screen.getByLabelText('searchPopover:language').textContent).toContain('Deutsch');
  });

  it('keeps and marks an incomplete year', () => {
    const onClose = vi.fn();
    show(<FilterPanel onClose={onClose} />);
    const from = screen.getByLabelText('searchPopover:from') as HTMLInputElement;
    fireEvent.change(from, { target: { value: '19' } });
    fireEvent.blur(from);
    expect(store.get(facetsAtom).yearStart).toBeUndefined();
    expect(from.value).toBe('19');
    expect(from.getAttribute('aria-invalid')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'searchPopover:showResults' }));
    expect(onClose).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(from);

    fireEvent.click(screen.getByRole('button', { name: 'searchPopover:clear' }));
    fireEvent.click(screen.getByRole('button', { name: 'searchPopover:showResults' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('does not take 0000 for a year', () => {
    show(<FilterPanel onClose={vi.fn()} />);
    const from = screen.getByLabelText('searchPopover:from');
    fireEvent.change(from, { target: { value: '0000' } });
    fireEvent.blur(from);
    expect(from.getAttribute('aria-invalid')).toBe('true');
  });

  it('clears the filters but keeps the order', () => {
    store.set(facetsAtom, { ...defaultFacets, language: 'German', sort: 'oldest' });
    show(<FilterPanel onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'searchPopover:clear' }));
    expect(store.get(activeFilterCountAtom)).toBe(0);
    expect(store.get(facetsAtom).sort).toBe('oldest');
  });

  it('leads to the finds from any view', () => {
    store.set(activeViewAtom, 'movies');
    const onClose = vi.fn();
    show(<FilterPanel onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'searchPopover:showResults' }));
    expect(store.get(activeViewAtom)).toBe('explore');
    expect(store.get(isBrowsingAllAtom)).toBe(true);
    expect(onClose).toHaveBeenCalledOnce();
  });
});

describe('search results', () => {
  it('shows a filter that only a link can set', () => {
    store.set(facetsAtom, { ...defaultFacets, mediaType: new Set([MediaType.Web]) });
    show(<ActiveFilters />);
    fireEvent.click(screen.getByRole('button', { name: 'itemCard:kinds.web' }));
    expect(store.get(facetsAtom).mediaType.size).toBe(0);
  });

  it('takes single filters away', () => {
    store.set(facetsAtom, { ...defaultFacets, yearStart: 1900, yearEnd: 1910, language: 'German' });
    show(
      <main id="main-content" tabIndex={-1}>
        <ActiveFilters />
      </main>,
    );
    fireEvent.click(screen.getByRole('button', { name: '1900–1910' }));
    expect(store.get(facetsAtom)).toMatchObject({ yearStart: undefined, language: 'German' });
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['Deutsch']);

    const last = screen.getByRole('button', { name: 'Deutsch' });
    expect(document.activeElement).toBe(last);
    fireEvent.click(last);
    expect(document.activeElement).toBe(screen.getByRole('main'));
  });

  it('changes the order', () => {
    show(<ResultsHeader />);
    fireEvent.click(screen.getByLabelText('searchPopover:sort'));
    fireEvent.click(screen.getByRole('button', { name: 'searchPopover:sorts.oldest' }));
    expect(store.get(facetsAtom).sort).toBe('oldest');
  });

  const grid = { ariaLabel: 'Finds', isLoading: false, isLoadingMore: false, hasMore: false };

  it('saves a find and takes it out again', () => {
    const moon = {
      identifier: 'moon',
      title: 'A Trip to the Moon',
      publicdate: '',
      mediatype: MediaType.Movies,
    };
    show(<ResultsGrid {...grid} results={[moon]} totalResults={1} error={null} />);
    const save = screen.getByRole('button', { name: 'itemCard:save' });
    fireEvent.click(save);
    expect(store.get(libraryItemIdentifiersAtom).has('moon')).toBe(true);
    expect(save.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(save);
    expect(store.get(libraryItemIdentifiersAtom).has('moon')).toBe(false);
  });

  it('offers a next step when nothing was found or loading failed', () => {
    const empty = { ...grid, results: [], totalResults: 0 };
    const onRetry = vi.fn();
    const { unmount } = show(
      <ResultsGrid {...empty} error={null} emptyAction={<button type="button">Clear</button>} />,
    );
    expect(screen.getByRole('button', { name: 'Clear' })).toBeTruthy();
    unmount();
    show(<ResultsGrid {...empty} error="No connection" onRetry={onRetry} />);
    expect(screen.getByRole('alert').textContent).toContain('No connection');
    fireEvent.click(screen.getByRole('button', { name: 'common:retry' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
