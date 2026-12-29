import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/contexts/ToastContext';
import ExplorerView from '@/pages/ExplorerView';
import ForYouView from '@/pages/ForYouView';
import VideothekView from '@/pages/VideothekView';
import { libraryItemsAtom } from '@/store/favorites';
import { pickedInterestsAtom } from '@/store/forYou';
import { type ArchiveItemSummary, type LibraryItem, MediaType } from '@/types';
import { AUDIO_SHELVES, BOOK_SHELVES, FILM_SHELVES, IMAGE_SHELVES } from '@/utils/shelves';
import { START_SOURCES } from '@/utils/startFinds';
import { TRAILS } from '@/utils/trails';
import { fitForShelf, fitToSuggest, preferTrusted, trustOf } from '@/utils/trust';

const { stored } = vi.hoisted(() => ({ stored: new Map<string, unknown>() }));
vi.mock('@/services/cacheService', async (load) => ({
  ...(await load<typeof import('@/services/cacheService')>()),
  hubTrendingCache: {
    get: async (key: string) => stored.get(key),
    set: async (key: string, value: unknown) => void stored.set(key, value),
  },
}));
vi.mock('@/services/searchCache', () => ({
  buildSearchCacheKey: () => 'key',
  getCachedSearchEntry: async () => undefined,
  setCachedSearchResult: async () => undefined,
}));
vi.mock('@/hooks/useLanguage', () => {
  const t = (key: string) => key;
  return { useLanguage: () => ({ t, language: 'en' }) };
});

const film = (title: string, more: Partial<ArchiveItemSummary> = {}) =>
  ({
    identifier: title.replace(/ /g, '-').toLowerCase(),
    title,
    mediatype: MediaType.Movies,
    publicdate: '2026-12-29',
    collection: ['prelinger'],
    ...more,
  }) as ArchiveItemSummary;

const GOOD = film('Duck and Cover');
/** Each of these stood on the live site on 29 December 2026, or is like one that did. */
const RELEASE = film('Muscle.1989.1080p.BluRay.REMUX.AVC.DTS-HD.MA.2.0');
const RESTRICTED = film('Home Movie 003321', { 'access-restricted-item': 'true' });
const UPLOAD = film('Nekromantik', { collection: ['feature_films', 'moviesandfilms'] });
const UNWANTED = [RELEASE, RESTRICTED, UPLOAD];

const show = (view: ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: 0 } } })}>
      <ToastProvider>{view}</ToastProvider>
    </QueryClientProvider>,
  );
const isArchiveUp = { current: true };

beforeEach(() => {
  stored.clear();
  isArchiveUp.current = true;
  vi.stubGlobal('IntersectionObserver', undefined);
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      if (!isArchiveUp.current) return new Response('', { status: 403 });
      const docs = [...UNWANTED, GOOD];
      return new Response(JSON.stringify({ response: { numFound: docs.length, start: 0, docs } }));
    }),
  );
  const saved: LibraryItem = {
    ...film('Saved already', { creator: 'Somebody' }),
    notes: '',
    tags: [],
    collections: [],
    addedAt: 1,
  };
  getDefaultStore().set(pickedInterestsAtom, null);
  getDefaultStore().set(libraryItemsAtom, { [saved.identifier]: saved });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const expectOnlyGoodOnes = async () => {
  await waitFor(() => expect(screen.getAllByText(GOOD.title).length).toBeGreaterThan(0));
  for (const { title } of UNWANTED) expect(screen.queryAllByText(title)).toEqual([]);
};

describe('what the app suggests on its own', () => {
  it.each([
    [2026, 11, 29],
    [2027, 0, 1],
    [2028, 1, 29],
  ])('keeps unchecked uploads off the start page on %i-%i-%i', async (year, month, day) => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(year, month, day, 12) });
    show(<ExplorerView />);
    await expectOnlyGoodOnes();
  });

  it('keeps them out of For You', async () => {
    show(<ForYouView />);
    await expectOnlyGoodOnes();
  });

  it('keeps them out of "New in the archive"', async () => {
    show(<VideothekView />);
    const shelf = await screen.findByRole('region', { name: 'videothek:collections.newly_added' });
    await waitFor(() => expect(shelf.textContent).toContain(GOOD.title));
    for (const { title } of UNWANTED) expect(shelf.textContent).not.toContain(title);
  });

  it('takes the shelf away if nothing is left of it', async () => {
    vi.mocked(fetch).mockImplementation(async () => {
      const response = { numFound: 1, start: 0, docs: [RELEASE] };
      return new Response(JSON.stringify({ response }));
    });
    show(<VideothekView />);
    await waitFor(() => expect(screen.queryAllByRole('region')).toEqual([]));
  });

  it('does not bring them back from an earlier visit', async () => {
    isArchiveUp.current = false;
    stored.set('popular-finds-v1', { savedAt: 1, items: [...UNWANTED, GOOD] });
    show(<ExplorerView />);
    await expectOnlyGoodOnes();
  });
});

const collectionsIn = (query: string) =>
  [...query.replace(/NOT collection:\S+/g, '').matchAll(/collection:(?:\(([^)]+)\)|([\w-]+))/g)]
    .flatMap(([, many, one]) => (many ?? one).split(' OR '))
    .filter(Boolean);

describe('trust in a source', () => {
  it.each(START_SOURCES)('is there for everything on the start page: %s', (source) => {
    for (const name of collectionsIn(source)) {
      expect(trustOf([name]), name).toMatch(/institution|curated/);
    }
  });

  it.each(TRAILS)('is there for every stop of the trail $key', ({ stops }) => {
    for (const name of stops.flatMap(collectionsIn)) {
      expect(trustOf([name]), name).toMatch(/institution|curated/);
    }
  });

  it('was decided for every shelf', () => {
    const shelves = [...FILM_SHELVES, ...AUDIO_SHELVES, ...IMAGE_SHELVES, ...BOOK_SHELVES];
    for (const name of shelves.flatMap(({ query }) => collectionsIn(query))) {
      expect(trustOf([name]), name).toBeDefined();
    }
  });

  it('takes the best one if a find is in several collections', () => {
    expect(trustOf(['moviesandfilms', 'silent_films'])).toBe('curated');
    expect(trustOf(['moviesandfilms'])).toBe('open');
    expect(trustOf(['somewhere'])).toBeUndefined();
  });
});

describe('what may stand on a shelf', () => {
  it.each([
    'The.Cameraman.1928.1080p.Blu-Ray.x264.AAC-YTS',
    'the.-cameraman.-1928.1080p.-blu-ray.x-264.-aac-y',
    'Film DVDRip',
    'Film_WEB-DL_720p',
  ])('is no copy with the name of a release: %s', (title) => {
    expect(fitForShelf([film(title), film('Plain', { identifier: title })])).toEqual([]);
  });

  it.each(['Web of Life', 'Ripley at Sea', 'Blue Rays of the Sun', 'Route 264', 'DVD Review 12'])(
    'is a find that only sounds alike: %s',
    (title) => {
      expect(fitForShelf([film(title)])).toHaveLength(1);
    },
  );

  it('is a book that can be borrowed, and a game that starts but cannot be downloaded', () => {
    const marked = { 'access-restricted-item': 'true' } as const;
    const book = film('Heidi', { ...marked, mediatype: MediaType.Texts, collection: ['iacl'] });
    const game = film('The Oregon Trail', {
      ...marked,
      mediatype: MediaType.Software,
      emulator: 'dosbox',
      collection: ['softwarelibrary_msdos_games', 'no-preview'],
    });
    expect(fitForShelf([book, game])).toEqual([book, game]);
  });

  it('is nothing that the archive itself plays down', () => {
    expect(fitForShelf([film('Adults only', { collection: ['deemphasize'] })])).toEqual([]);
  });

  it('comes from an unknown source only if there is too little else', () => {
    const unknown = film('Unknown', { collection: ['somewhere'] });
    const known = ['a', 'b', 'c', 'd', 'e', 'f'].map((name) => film(name));
    expect(preferTrusted([unknown, ...known])).toEqual(known);
    expect(preferTrusted([unknown, GOOD])).toEqual([GOOD, unknown]);
  });

  it('is an upload too, but only on its own shelf and not as a suggestion', () => {
    expect(fitForShelf([UPLOAD])).toHaveLength(1);
    expect(fitToSuggest([UPLOAD])).toEqual([]);
    expect(fitToSuggest([{ ...UPLOAD, identifier: 'Frankenstein_1910' }])).toHaveLength(1);
  });
});
