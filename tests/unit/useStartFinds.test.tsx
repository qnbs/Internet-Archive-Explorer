import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAddedOnThisDay } from '@/hooks/useStartFinds';
import type { ArchiveItemSummary, ArchiveSearchResponse } from '@/types';
import { START_SOURCES } from '@/utils/startFinds';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ t: (key: string) => key, language: 'en' }),
}));
vi.mock('@/utils/offlineHubCache', () => ({
  loadPopularFinds: vi.fn(async () => null),
  persistPopularFinds: vi.fn(async () => undefined),
}));
vi.mock('@/services/archiveService', () => ({ searchArchive: vi.fn() }));
const { searchArchive } = await import('@/services/archiveService');

const KINDS = ['movies', 'audio', 'texts', 'software', 'image'];
const HAS_DATE = /publicdate/;

const answer = (docs: ArchiveItemSummary[]) =>
  ({ response: { numFound: docs.length, start: 0, docs } }) as ArchiveSearchResponse;

/** The finds of every source that a query asks for, the most viewed first, as the archive does. */
const search = (query: string, rows: number): ArchiveItemSummary[] =>
  START_SOURCES.flatMap((source, index) =>
    query.includes(source)
      ? Array.from({ length: 100 }, (_, place) => ({
          identifier: `${KINDS[index]}-${place}`,
          title: KINDS[index],
          mediatype: KINDS[index],
          publicdate: '2020-12-30',
          // The recordings have far more views than everything else.
          downloads: (KINDS[index] === 'audio' ? 1_000_000 : 0) + 100 - place,
        }))
      : [],
  )
    .sort((a, b) => b.downloads - a.downloads)
    .slice(0, rows) as unknown as ArchiveItemSummary[];

const openRow = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderHook(() => useAddedOnThisDay(true), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  }).result;
};

const kindsOf = (items: ArchiveItemSummary[]) =>
  items.map(({ mediatype }) => mediatype as string).sort();

describe('useAddedOnThisDay', () => {
  beforeEach(() => {
    vi.mocked(searchArchive).mockReset();
  });

  it('shows every kind, also if one has far more views than the others', async () => {
    vi.mocked(searchArchive).mockImplementation(async (query, _page, _sorts, _fields, rows) =>
      answer(HAS_DATE.test(query) ? search(query, rows ?? 0) : []),
    );
    const row = openRow();
    await waitFor(() => expect(row.current.items).toHaveLength(15));
    expect(kindsOf(row.current.items)).toEqual(KINDS.flatMap((kind) => [kind, kind, kind]).sort());
  });

  it('copes with one source that fails, and reports it if all do', async () => {
    vi.mocked(searchArchive).mockImplementation(async (query, _page, _sorts, _fields, rows) => {
      if (query.includes(START_SOURCES[1])) throw new Error('offline');
      return answer(HAS_DATE.test(query) ? search(query, rows ?? 0) : []);
    });
    const row = openRow();
    await waitFor(() => expect(row.current.items).toHaveLength(15));
    expect(kindsOf(row.current.items)).not.toContain('audio');

    // Nothing was added on this day, which is no reason for an error.
    vi.mocked(searchArchive).mockImplementation(async (query) => {
      if (query.includes(START_SOURCES[1])) throw new Error('offline');
      return answer([]);
    });
    const empty = openRow();
    await waitFor(() => expect(empty.current.isLoading).toBe(false));
    expect(empty.current.error).toBeNull();

    vi.mocked(searchArchive).mockRejectedValue(new Error('offline'));
    const failed = openRow();
    await waitFor(() => expect(failed.current.error).not.toBeNull());
  });
});
