import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useUploaderStats } from '@/hooks/useUploaderStats';
import { getAccountUploads } from '@/services/archiveService';
import { loadProfileHoldings, loadProfileUploads } from '@/services/profileUploads';
import { MediaType, type Profile } from '@/types';
import {
  accountOf,
  getVerifiedScreenname,
  isEmail,
  nameFromIdentifier,
  readAccountName,
} from '@/utils/profileUtils';

const details = { screenname: 'Ada L', user_item_identifier: '@ada_l', user_since: '2014-02-03' };
const uploads = {
  hits: {
    total: 7,
    hits: [
      { fields: { identifier: 'one', title: 'One', mediatype: 'texts', publicdate: '2020-01-01' } },
    ],
  },
  aggregations: {
    mediatype: {
      buckets: [
        { key: 'texts', doc_count: 2 },
        { key: 'audio', doc_count: 1 },
        { key: 'etree', doc_count: 3 },
        { key: 'collection', doc_count: 1 },
      ],
    },
  },
};

const asked: URL[] = [];
let accountAnswer = () => new Response();
beforeEach(() => {
  asked.length = 0;
  accountAnswer = () =>
    new Response(
      JSON.stringify({
        response: {
          body: {
            page_elements: { uploads },
            account_extra_info: { account_details: details },
          },
        },
      }),
    );
  vi.stubGlobal(
    'fetch',
    vi.fn(async (address: string) => {
      const url = new URL(address, 'https://archive.org');
      asked.push(url);
      if (url.pathname.startsWith('/services/')) return accountAnswer();
      return new Response(JSON.stringify({ response: { numFound: 4, start: 0, docs: [] } }));
    }),
  );
});

const ada: Profile = { name: 'Ada L', searchIdentifier: '@ada_l', type: 'uploader' };

describe('the uploads of an account', () => {
  it('come with who the account is and how many there are of each kind', async () => {
    const answer = await getAccountUploads('@ada_l');
    expect(answer?.account).toEqual({ id: '@ada_l', name: 'Ada L', since: '2014-02-03' });
    expect(answer?.response.numFound).toBe(7);
    expect(answer?.response.docs[0].identifier).toBe('one');
    expect(answer?.counts.etree).toBe(3);
  });

  const refuse = (message: string) => () =>
    new Response(JSON.stringify({ response: { error: { message } } }), { status: 400 });

  it('are `null` if the archive does not know the account', async () => {
    accountAnswer = refuse('could not fetch an account with user item identifier @nobody');
    expect(await getAccountUploads('@nobody')).toBeNull();
  });

  it('fail if the archive does not accept the request, whoever the account is', async () => {
    accountAnswer = refuse('Invalid request (the request parameter "filter_map" …)');
    await expect(getAccountUploads('@ada_l')).rejects.toThrow();
  });

  it('are asked for without an empty filter, which the archive refuses', async () => {
    await getAccountUploads('@ada_l');
    expect(asked[0].searchParams.has('filter_map')).toBe(false);
  });

  it('can be sorted, searched and narrowed down', async () => {
    await loadProfileUploads(ada, {
      page: 2,
      limit: 24,
      sort: 'titleSorter',
      mediaType: MediaType.Audio,
      language: 'German',
      text: ' tea & cake ',
    });
    const { searchParams: params } = asked[0];
    expect(params.get('page_target')).toBe('@ada_l');
    expect([params.get('page'), params.get('sort')]).toEqual(['2', 'titleSorter:asc']);
    expect(params.get('user_query')).toBe('tea & cake');
    const filters = JSON.parse(params.get('filter_map') ?? '');
    expect(filters.mediatype).toEqual({ audio: 'inc', etree: 'inc' });
    expect(filters.language).toMatchObject({ German: 'inc', ger: 'inc' });
  });

  it('are counted with one request for all media types', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useUploaderStats(ada), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });
    await waitFor(() => expect(result.current.stats).not.toBeNull());
    expect(result.current.stats).toMatchObject({ total: 7, texts: 2, audio: 4, collections: 1 });
    expect(result.current.stats).toMatchObject({ movies: 0, favorites: 4, reviews: 4 });
    const searches = asked.map(({ searchParams }) => searchParams.get('q')).filter(Boolean);
    expect(searches.sort()).toEqual(['collection:("fav-ada_l")', 'reviewer:("Ada L")']);
    const others = asked.filter(({ pathname }) => !pathname.includes('/locales/'));
    expect(others.map(({ pathname }) => pathname).sort()).toEqual([
      '/advancedsearch.php',
      '/advancedsearch.php',
      '/services/search/beta/page_production/',
    ]);
  });

  it('are searched by name for a profile without a known account', async () => {
    const creator: Profile = { name: 'Ada', searchIdentifier: 'Ada', type: 'creator' };
    await loadProfileUploads(creator, { text: 'tea' });
    await loadProfileHoldings({ ...creator, type: 'uploader' }, MediaType.Web, {
      page: 1,
      limit: 9,
    });
    expect(asked[0].searchParams.get('q')).toBe('creator:("Ada") AND (tea)');
    expect(asked[1].searchParams.get('q')).toBe('uploader:("Ada") AND mediatype:web');
  });
});

describe('the name of an account', () => {
  it('is read from everything people type or paste', () => {
    for (const text of [
      'Jason Scott',
      '@jason_scott',
      ' jason_scott ',
      'https://archive.org/details/@jason_scott?tab=uploads',
      'archive.org/details/@Jason_Scott/',
    ]) {
      expect(readAccountName(text)).toBe('@jason_scott');
    }
  });

  it('is not an email address', () => {
    expect(isEmail('ada@example.org')).toBe(true);
    expect(isEmail('ada@example')).toBe(true);
    expect(isEmail('@ada_l')).toBe(false);
    expect(isEmail('https://archive.org/details/@ada_l')).toBe(false);
    expect(isEmail('https://archive.org/details/@ada_l?version=1.5')).toBe(false);
  });

  it('may have a dot once the archive has confirmed it', () => {
    const john: Profile = { name: 'John', searchIdentifier: '@john.doe', type: 'uploader' };
    expect(getVerifiedScreenname(john)).toBe('john.doe');
    expect(getVerifiedScreenname({ ...john, searchIdentifier: 'john.doe' })).toBeUndefined();
  });

  it('is only sure for a profile that was found by it', () => {
    expect(accountOf(ada)).toBe('@ada_l');
    expect(accountOf({ ...ada, searchIdentifier: 'ada@example.org' })).toBeUndefined();
    expect(accountOf({ ...ada, type: 'creator' })).toBeUndefined();
    expect(nameFromIdentifier('@ada_l')).toBe('ada_l');
    expect(nameFromIdentifier('ada@example.org')).toBe('ada');
  });
});
