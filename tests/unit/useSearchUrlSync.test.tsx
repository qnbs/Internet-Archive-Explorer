import { act, render, screen } from '@testing-library/react';
import { getDefaultStore, useAtom, useAtomValue } from 'jotai';
import { StrictMode } from 'react';
import { MemoryRouter, useSearchParams } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSearchAndGo } from '@/hooks/useSearchAndGo';
import { useSearchUrlSync } from '@/hooks/useSearchUrlSync';
import { useUrlSync } from '@/hooks/useUrlSync';
import { activeViewAtom } from '@/store/app';
import {
  defaultFacets,
  facetsAtom,
  searchNavigationPendingAtom,
  searchQueryAtom,
} from '@/store/search';
import { MediaType } from '@/types';

function TestComponent() {
  useSearchUrlSync();
  const [searchQuery, setSearchQuery] = useAtom(searchQueryAtom);
  const [facets, setFacets] = useAtom(facetsAtom);
  const [searchParams] = useSearchParams();

  return (
    <div>
      <div data-testid="query">{searchQuery}</div>
      <div data-testid="facets">
        {JSON.stringify({ ...facets, mediaType: Array.from(facets.mediaType) })}
      </div>
      <div data-testid="params">{searchParams.toString()}</div>
      <button type="button" data-testid="set-query" onClick={() => setSearchQuery('archives')}>
        Set query
      </button>
      <button
        type="button"
        data-testid="set-facets"
        onClick={() =>
          setFacets({
            mediaType: new Set<MediaType>([MediaType.Texts, MediaType.Audio]),
            availability: 'free',
            language: 'English',
            yearStart: 1900,
            yearEnd: 2000,
            collection: 'foo',
          })
        }
      >
        Set facets
      </button>
      <button
        type="button"
        data-testid="clear-all"
        onClick={() => {
          setSearchQuery('');
          setFacets({ mediaType: new Set<MediaType>(), availability: 'all' });
        }}
      >
        Clear all
      </button>
    </div>
  );
}

function renderWithRouter(initialEntries?: string[]) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <TestComponent />
    </MemoryRouter>,
  );
}

function SearchResultsHarness() {
  useSearchUrlSync();
  const searchQuery = useAtomValue(searchQueryAtom);
  const [searchParams] = useSearchParams();

  return (
    <div>
      <div data-testid="active-query">{searchQuery}</div>
      <div data-testid="active-params">{searchParams.toString()}</div>
    </div>
  );
}

function ImagesHubHarness() {
  const searchAndGo = useSearchAndGo();

  return (
    <button
      type="button"
      data-testid="open-museum-collection"
      onClick={() => searchAndGo('collection:met', { mediaType: new Set([MediaType.Image]) })}
    >
      Open museum collection
    </button>
  );
}

function NavigationHarness() {
  useUrlSync();
  const activeView = useAtomValue(activeViewAtom);

  return activeView === 'image' ? <ImagesHubHarness /> : <SearchResultsHarness />;
}

function renderNavigationHarness(initialEntries: string[]) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <NavigationHarness />
    </MemoryRouter>,
  );
}

describe('useSearchUrlSync', () => {
  beforeEach(() => {
    getDefaultStore().set(searchQueryAtom, '');
    getDefaultStore().set(facetsAtom, defaultFacets);
    getDefaultStore().set(searchNavigationPendingAtom, false);
  });

  it('keeps the search of a link when Strict Mode runs the effects twice', () => {
    render(
      <StrictMode>
        <MemoryRouter initialEntries={['/?q=moon&mediaType=audio']}>
          <TestComponent />
        </MemoryRouter>
      </StrictMode>,
    );
    expect(screen.getByTestId('query').textContent).toBe('moon');
    expect(screen.getByTestId('params').textContent).toBe('q=moon&mediaType=audio');
  });

  it('restores the search query from ?q=', () => {
    renderWithRouter(['/?q=library']);
    expect(screen.getByTestId('query').textContent).toBe('library');
  });

  it('leaves the default order out of the address', () => {
    renderWithRouter(['/?q=library&sort=oldest']);
    act(() => getDefaultStore().set(facetsAtom, { ...defaultFacets, sort: 'relevance' }));
    expect(screen.getByTestId('params').textContent).toBe('q=library');
  });

  it('restores all facet params from the URL', () => {
    renderWithRouter([
      '/?mediaType=texts,audio&availability=free&language=English&yearStart=1900&yearEnd=2000&collection=foo&sort=oldest',
    ]);

    const facets = JSON.parse(screen.getByTestId('facets').textContent ?? '') as {
      mediaType: string[];
      availability: string;
      language?: string;
      yearStart?: number;
      yearEnd?: number;
      sort?: string;
      collection?: string;
    };
    expect(new Set(facets.mediaType)).toEqual(new Set(['texts', 'audio']));
    expect(facets.availability).toBe('free');
    expect(facets.language).toBe('English');
    expect(facets.yearStart).toBe(1900);
    expect(facets.yearEnd).toBe(2000);
    expect(facets.sort).toBe('oldest');
    expect(facets.collection).toBe('foo');
  });

  it('writes the search query to the URL', () => {
    renderWithRouter(['/']);
    expect(screen.getByTestId('params').textContent).toBe('');

    act(() => {
      screen.getByTestId('set-query').click();
    });

    expect(screen.getByTestId('query').textContent).toBe('archives');
    expect(screen.getByTestId('params').textContent).toBe('q=archives');
  });

  it('writes facets to the URL', () => {
    renderWithRouter(['/']);

    act(() => {
      screen.getByTestId('set-facets').click();
    });

    const params = new URLSearchParams(screen.getByTestId('params').textContent ?? '');
    expect(params.get('mediaType')).toBe('texts,audio');
    expect(params.get('availability')).toBe('free');
    expect(params.get('language')).toBe('English');
    expect(params.get('yearStart')).toBe('1900');
    expect(params.get('yearEnd')).toBe('2000');
    expect(params.get('collection')).toBe('foo');
  });

  it('removes params when query and facets return to defaults', () => {
    renderWithRouter(['/?q=foo&mediaType=texts&availability=free']);
    expect(screen.getByTestId('params').textContent).not.toBe('');

    act(() => {
      screen.getByTestId('clear-all').click();
    });

    expect(screen.getByTestId('query').textContent).toBe('');
    expect(screen.getByTestId('params').textContent).toBe('');
  });

  it('ignores invalid mediaType and availability values', () => {
    renderWithRouter(['/?mediaType=invalid,alsobad&availability=nope']);
    const facets = JSON.parse(screen.getByTestId('facets').textContent ?? '') as {
      mediaType: string[];
      availability: string;
    };
    expect(facets.mediaType).toEqual([]);
    expect(facets.availability).toBe('all');
  });

  it('keeps a hub shortcut query when navigating into Explorer from a different view', async () => {
    getDefaultStore().set(activeViewAtom, 'image');
    getDefaultStore().set(searchQueryAtom, 'previous search');
    getDefaultStore().set(facetsAtom, {
      ...defaultFacets,
      mediaType: new Set([MediaType.Audio]),
    });

    renderNavigationHarness(['/?view=image&q=previous+search&mediaType=audio']);

    act(() => {
      screen.getByTestId('open-museum-collection').click();
    });

    await screen.findByTestId('active-query');
    expect(screen.getByTestId('active-query').textContent).toBe('collection:met');

    const params = new URLSearchParams(screen.getByTestId('active-params').textContent ?? '');
    expect(params.get('q')).toBe('collection:met');
    expect(params.get('mediaType')).toBe(MediaType.Image);
    expect(params.get('view')).toBeNull();
  });

  it('writes hub shortcut query and facets to the URL when there was no prior search', async () => {
    getDefaultStore().set(activeViewAtom, 'image');

    renderNavigationHarness(['/?view=image']);

    act(() => {
      screen.getByTestId('open-museum-collection').click();
    });

    await screen.findByTestId('active-query');
    expect(screen.getByTestId('active-query').textContent).toBe('collection:met');

    const params = new URLSearchParams(screen.getByTestId('active-params').textContent ?? '');
    expect(params.get('q')).toBe('collection:met');
    expect(params.get('mediaType')).toBe(MediaType.Image);
    expect(params.get('view')).toBeNull();
  });

  it('writes search query to the URL when Explorer mounts with pre-set atoms and an empty URL', () => {
    getDefaultStore().set(searchQueryAtom, 'collection:met');
    getDefaultStore().set(facetsAtom, {
      ...defaultFacets,
      mediaType: new Set([MediaType.Image]),
    });

    renderWithRouter(['/']);

    expect(screen.getByTestId('query').textContent).toBe('collection:met');
    const params = new URLSearchParams(screen.getByTestId('params').textContent ?? '');
    expect(params.get('q')).toBe('collection:met');
    expect(params.get('mediaType')).toBe(MediaType.Image);
  });
});
