import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, renderHook, screen, waitFor } from '@testing-library/react';
import { createStore } from 'jotai';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReviewCard } from '@/components/ReviewCard';
import { UploaderCollections } from '@/components/uploader/UploaderCollections';
import { UploaderReviewsTab } from '@/components/uploader/UploaderReviewsTab';
import { useUploaderStats } from '@/hooks/useUploaderStats';
import { UPLOADER_DATA } from '@/pages/uploaderData';
import { getReviewsByUploader } from '@/services/archiveService';
import { removeUploaderFavoriteAtom, uploaderFavoritesAtom } from '@/store/favorites';
import { MediaType, type Profile } from '@/types';

const asked: string[] = [];
let docs: Record<string, unknown>[] = [];
beforeEach(() => {
  asked.length = 0;
  docs = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (address: string) => {
      asked.push(new URL(address, 'https://archive.org').searchParams.get('q') ?? '');
      const body = { response: { numFound: docs.length, start: 0, docs } };
      return new Response(JSON.stringify(body));
    }),
  );
});

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

const jason = UPLOADER_DATA.find(({ username }) => username === 'Jason Scott');
const profile: Profile = {
  name: 'Jason Scott',
  searchIdentifier: jason?.searchUploader ?? '',
  type: 'uploader',
  curatedData: jason,
};

describe('a profile of what somebody made', () => {
  it('still shows the collections of the account', async () => {
    render(<UploaderCollections profile={profile} />, { wrapper });
    await waitFor(() => expect(asked.join()).toContain('uploader:("jscott@archive.org")'));
  });

  it('counts works by the creator and collections by the account', async () => {
    const { result } = renderHook(() => useUploaderStats(profile), { wrapper });
    await waitFor(() => expect(result.current.stats).not.toBeNull());
    expect(asked).toContain('creator:("Jason Scott")');
    expect(asked).toContain('uploader:("jscott@archive.org") AND mediatype:collection');
    expect(asked.join()).not.toContain('uploader:("Jason Scott")');
  });
});

describe('people who followed him before', () => {
  it('still do, and can stop', () => {
    const store = createStore();
    store.set(uploaderFavoritesAtom, ['jason@textfiles.com', 'jakej@archive.org', 'Jason Scott']);
    expect(store.get(uploaderFavoritesAtom)).toEqual(['Jason Scott', 'jakej@archive.org']);
    store.set(removeUploaderFavoriteAtom, 'Jason Scott');
    expect(store.get(uploaderFavoritesAtom)).toEqual(['jakej@archive.org']);
  });

  it('leaves every other name as it is', () => {
    const store = createStore();
    const names = ['constructor', 'toString', '__proto__'];
    store.set(uploaderFavoritesAtom, names);
    expect(store.get(uploaderFavoritesAtom)).toEqual(names);
  });
});

describe('reviews by one person', () => {
  const tetris = {
    identifier: 'msdos_Tetris_1986',
    title: 'Tetris',
    publicdate: '2014-01-01T00:00:00Z',
    mediatype: MediaType.Software,
    reviewer: ['Somebody', 'Jason Scott'],
    reviewtitle: ['Error', 'Keys'],
    reviewbody: ['It does not start.', 'Use the arrow keys.'],
    reviewdate: '2026-11-29T20:52:21Z',
  };
  const load = async () => (await getReviewsByUploader('Jason Scott', 1)).response.docs;

  it('shows the words of that person, not those of the first reviewer', async () => {
    docs = [tetris];
    const [review] = await load();
    expect([review.reviewtitle, review.reviewbody]).toEqual(['Keys', 'Use the arrow keys.']);
    // The date belongs to the latest review, whoever wrote it.
    expect(review.reviewdate).toBeUndefined();
    render(<ReviewCard review={review} />, { wrapper });
    expect(screen.queryByText(/reviewedOn/)).toBeNull();
  });

  it('leaves a title out that could belong to somebody else', async () => {
    docs = [{ ...tetris, reviewtitle: ['Keys'] }];
    const [review] = await load();
    expect([review.reviewtitle, review.reviewbody]).toEqual([undefined, 'Use the arrow keys.']);
  });

  it('goes on if the first page only has similar names', async () => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(private readonly tell: (entries: { isIntersecting: boolean }[]) => void) {}
        observe() {
          queueMicrotask(() => this.tell([{ isIntersecting: true }]));
        }
        disconnect() {
          return undefined;
        }
      },
    );
    vi.stubGlobal(
      'fetch',
      vi.fn(async (address: string) => {
        const isFirst = new URL(address, 'https://archive.org').searchParams.get('page') === '1';
        const find = isFirst ? { ...tetris, reviewer: ['Jason Scott Smith'] } : tetris;
        return new Response(JSON.stringify({ response: { numFound: 25, start: 0, docs: [find] } }));
      }),
    );
    render(<UploaderReviewsTab profile={profile} />, { wrapper });
    expect(await screen.findByText('Use the arrow keys.')).toBeTruthy();
  });

  it('keeps the date of a single review and drops finds of similar names', async () => {
    docs = [
      { ...tetris, reviewer: 'Jason Scott', reviewtitle: 'Keys', reviewbody: 'Arrow keys.' },
      { ...tetris, identifier: 'other', reviewer: ['Jason Scott Smith'] },
    ];
    const reviews = await load();
    expect(reviews.map(({ identifier }) => identifier)).toEqual(['msdos_Tetris_1986']);
    expect(reviews[0].reviewdate).toBe(tetris.reviewdate);
  });
});
