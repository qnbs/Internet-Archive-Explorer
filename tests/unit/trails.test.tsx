import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DailyTrail } from '@/components/home/DailyTrail';
import de from '@/locales/de/explorer.json';
import en from '@/locales/en/explorer.json';
import { searchQueryAtom } from '@/store/search';
import type { ArchiveItemSummary } from '@/types';
import { mixStops, TRAILS, trailOfTheDay } from '@/utils/trails';
import { LOOKED_AFTER } from '@/utils/trust';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ t: (key: string) => key, language: 'en' }),
}));

const find = (identifier: string, title: string, mediatype: string) =>
  ({ identifier, title, mediatype }) as ArchiveItemSummary;

describe('the trail of the day', () => {
  it('stays the same all day and is another one on the next', () => {
    const early = trailOfTheDay(new Date(2026, 11, 29, 0, 1));
    expect(trailOfTheDay(new Date(2026, 11, 29, 23, 59))).toBe(early);
    expect(trailOfTheDay(new Date(2026, 11, 30, 0, 1))).not.toBe(early);
  });

  it('shows every trail once before one comes up again, also over the clock change', () => {
    const days = TRAILS.map((_, index) => trailOfTheDay(new Date(2026, 2, 22 + index, 0, 30)));
    expect(new Set(days).size).toBe(TRAILS.length);
  });

  it('has a title and a note for every trail in both languages', () => {
    for (const { key } of TRAILS) {
      for (const texts of [de.trail, en.trail]) {
        const text = (texts as Record<string, unknown>)[key];
        expect(text, key).toEqual({ title: expect.any(String), note: expect.any(String) });
      }
    }
  });
});

it('takes one copy of each work, and the kinds in turn', () => {
  const films = [
    find('a', 'Frankenstein', 'movies'),
    find('b', 'Frankenstein (1910)', 'movies'),
    find('c', '1931', 'movies'),
  ];
  const books = [
    find('d', 'Frankenstein; or, The modern Prometheus', 'texts'),
    find('e', '???', 'texts'),
  ];
  expect(mixStops([films, books], 9).map(({ identifier }) => identifier)).toEqual([
    'a',
    'd',
    'c',
    'e',
  ]);
});

describe('on the start page', () => {
  const answer = vi.fn<(query: string) => object[] | null>();
  const ONLY_LOOKED_AFTER = ` AND ${LOOKED_AFTER}`;
  /** What the app asked for. Every question has to leave out what nobody looks after. */
  const asked = () =>
    answer.mock.calls.map(([query]) => {
      expect(query).toContain(ONLY_LOOKED_AFTER);
      return query.replace(ONLY_LOOKED_AFTER, '');
    });
  const open = () =>
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <DailyTrail />
      </QueryClientProvider>,
    );

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 29, 12) });
    answer.mockReset().mockReturnValue([]);
    vi.stubGlobal(
      'fetch',
      vi.fn(async (address: string) => {
        const query = new URL(address, 'https://archive.org').searchParams.get('q') ?? '';
        const docs = answer(query);
        if (!docs) return new Response('', { status: 403 });
        return new Response(
          JSON.stringify({ response: { numFound: docs.length, start: 0, docs } }),
        );
      }),
    );
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const today = trailOfTheDay(new Date(2026, 11, 29));

  it('goes on if one stop cannot be reached', async () => {
    answer.mockImplementation((query) =>
      query.startsWith(today.stops[0]) ? null : [find('x', 'Another find', 'texts')],
    );
    open();
    expect(await screen.findByText('Another find')).toBeTruthy();
    expect(asked().sort()).toEqual([...today.stops].sort());
  });

  it('says so if no stop can be reached', async () => {
    answer.mockReturnValue(null);
    open();
    expect(await screen.findByRole('button', { name: 'common:retry' })).toBeTruthy();
    expect(screen.queryByText('explorer:trail.empty')).toBeNull();
  });

  it('asks for nothing before it comes close to the screen', () => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
    open();
    expect(screen.getByRole('region').getAttribute('aria-busy')).toBe('true');
    expect(asked()).toEqual([]);
  });

  it('leads to every other trail, and on to the search', async () => {
    const other = TRAILS.find((trail) => trail !== today) ?? today;
    open();
    fireEvent.click(screen.getByLabelText('explorer:trail.choose'));
    fireEvent.click(screen.getByRole('button', { name: `explorer:trail.${other.key}.title` }));
    await waitFor(() => expect(asked()).toEqual(expect.arrayContaining([...other.stops])));
    expect(await screen.findByText('common:noResultsFound')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'explorer:trail.goOn' }));
    expect(getDefaultStore().get(searchQueryAtom)).toBe(other.words);
  });

  it('asks for one language only if somebody wants that', async () => {
    open();
    await waitFor(() => expect(asked()).toHaveLength(today.stops.length));
    expect(asked().join()).not.toContain('language:');
    answer.mockClear();
    fireEvent.click(screen.getByLabelText('searchPopover:language'));
    fireEvent.click(screen.getByText('German'));
    await waitFor(() => expect(asked()).toHaveLength(today.stops.length));
    for (const query of asked()) expect(query).toMatch(/ AND language:\(.*"ger"/);
    expect(await screen.findByText('explorer:trail.empty')).toBeTruthy();
  });
});
