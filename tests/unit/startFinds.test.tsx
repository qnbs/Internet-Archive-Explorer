import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import type React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OnThisDay } from '@/components/OnThisDay';
import { ToastProvider } from '@/contexts/ToastContext';
import ExplorerView from '@/pages/ExplorerView';
import ForYouView from '@/pages/ForYouView';
import type { ArchiveItemSummary } from '@/types';

const { searchArchive, stored } = vi.hoisted(() => ({
  searchArchive: vi.fn(),
  stored: new Map<string, unknown>(),
}));

vi.mock('@/services/archiveService', async (load) => ({
  ...(await load<typeof import('@/services/archiveService')>()),
  searchArchive,
}));
vi.mock('@/services/cacheService', async (load) => ({
  ...(await load<typeof import('@/services/cacheService')>()),
  hubTrendingCache: {
    get: async (key: string) => stored.get(key),
    set: async (key: string, value: unknown) => void stored.set(key, value),
  },
}));
vi.mock('@/hooks/useLanguage', () => {
  const t = (key: string) => key;
  return { useLanguage: () => ({ t, language: 'en' }) };
});

const find = (mediatype: string, number: number, title = `${mediatype} ${number}`) =>
  ({ identifier: `${mediatype}-${number}`, title, mediatype }) as ArchiveItemSummary;

const answer = (docs: ArchiveItemSummary[]) => ({
  response: { numFound: docs.length, start: 0, docs },
});

const KINDS = ['movies', 'audio', 'texts', 'software', 'image'];

/** Answers like the archive: the word "featured" stands in the description of collections. */
const archive = async (query: string) => {
  if (query === '' || query === 'featured') return answer([find('collection', 1)]);
  if (!query.includes('collection:')) return answer([find('web', 1, 'Mega001 Crawl Data')]);
  if (query.includes('publicdate:')) {
    return answer(KINDS.flatMap((kind) => [find(kind, 1), find(kind, 100), find(kind, 101)]));
  }
  const kind = KINDS.find((name) => query.includes(`mediatype:${name}`)) ?? 'movies';
  return answer([1, 2, 3, 4, 5, 6].map((number) => find(kind, number)));
};

const show = (view: React.ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: 0 } } })}>
      <ToastProvider>{view}</ToastProvider>
    </QueryClientProvider>,
  );

const row = async (name: string) => {
  const region = await screen.findByRole('region', { name });
  await waitFor(() => expect(region.getAttribute('aria-busy')).toBe('false'));
  return region;
};
const titlesIn = (region: HTMLElement) =>
  within(region)
    .getAllByRole('article')
    .map((card) => card.querySelector('[title]')?.getAttribute('title'));

/** Like a browser where nothing further down has come close to the screen yet. */
class FarAway {
  static all: FarAway[] = [];
  observe = vi.fn();
  disconnect = vi.fn();
  constructor(readonly tell: (entries: { isIntersecting: boolean }[]) => void) {
    FarAway.all.push(this);
  }
}
const scrollDown = () =>
  act(() => {
    for (const { tell } of FarAway.all) tell([{ isIntersecting: true }]);
  });

beforeEach(() => {
  FarAway.all = [];
  vi.stubGlobal('IntersectionObserver', FarAway);
  localStorage.clear();
  stored.clear();
  searchArchive.mockReset().mockImplementation(archive);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe.each([
  ['the start page', <ExplorerView key="start" />],
  ['"For you"', <ForYouView key="for-you" />],
])('finds on %s', (_name, view) => {
  it('shows finds of all kinds, never collections or crawl data', async () => {
    show(view);
    const popular = titlesIn(await row('explorer:trending'));
    expect(popular).toHaveLength(15);
    expect(popular.slice(0, 5)).toEqual(KINDS.map((kind) => `${kind} 1`));
    scrollDown();
    const added = titlesIn(await row('explorer:onThisDay'));
    expect([...popular, ...added].join()).not.toMatch(/collection|Crawl/);
  });

  it('shows no find twice and asks the archive five times before anybody scrolls', async () => {
    show(view);
    const popular = titlesIn(await row('explorer:trending'));
    expect(searchArchive).toHaveBeenCalledTimes(5);
    scrollDown();
    const added = titlesIn(await row('explorer:onThisDay'));
    expect(added).toHaveLength(10);
    expect(new Set([...popular, ...added]).size).toBe(popular.length + added.length);
  });
});

describe('the row for this day', () => {
  it('is gone without finds, and asks again after coming back', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: 0 } } });
    searchArchive.mockImplementation(async (query: string) =>
      query.includes('publicdate:') ? answer([]) : archive(query),
    );
    const open = () =>
      render(
        <QueryClientProvider client={client}>
          <ToastProvider>
            <OnThisDay />
          </ToastProvider>
        </QueryClientProvider>,
      );
    const first = open();
    scrollDown();
    await waitFor(() => expect(screen.queryByRole('region')).toBeNull());
    first.unmount();

    searchArchive.mockImplementation(archive);
    await client.invalidateQueries({ queryKey: ['startFinds', 'added'], refetchType: 'none' });
    open();
    scrollDown();
    expect(titlesIn(await row('explorer:onThisDay'))).toHaveLength(10);
  });
});

describe('popular finds without a full answer', () => {
  it('keeps the other kinds when one request fails', async () => {
    searchArchive.mockImplementation(async (query: string) => {
      if (query.includes('mediatype:texts')) throw new Error('busy');
      return archive(query);
    });
    show(<ExplorerView />);
    const popular = titlesIn(await row('explorer:trending'));
    expect(popular).toContain('movies 1');
    expect(popular.join()).not.toContain('texts');
  });

  it('falls back to the stored finds, and else says that it failed', async () => {
    const first = show(<ExplorerView />);
    await row('explorer:trending');
    first.unmount();
    searchArchive.mockRejectedValue(new Error('offline'));
    const second = show(<ExplorerView />);
    expect(titlesIn(await row('explorer:trending'))).toContain('movies 1');
    second.unmount();
    stored.clear();
    show(<ExplorerView />);
    expect(within(await row('explorer:trending')).getByRole('alert')).toBeTruthy();
  });
});
