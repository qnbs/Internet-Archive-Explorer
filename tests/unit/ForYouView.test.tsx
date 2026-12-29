import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ForYouView from '@/pages/ForYouView';
import { libraryItemsAtom } from '@/store/favorites';
import { pickedInterestsAtom } from '@/store/forYou';
import { searchHistoryAtom } from '@/store/search';
import { type LibraryItem, MediaType } from '@/types';
import {
  chooseInterests,
  findInterests,
  mediaTypesOf,
  queryOf,
  searchFor,
} from '@/utils/interests';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    t: (key: string, values: Record<string, unknown> = {}) =>
      [key, ...Object.values(values)].join(' '),
    language: 'en',
  }),
}));
vi.mock('@/components/home/PopularFinds', () => ({ PopularFinds: () => null }));
vi.mock('@/components/OnThisDay', () => ({ OnThisDay: () => null }));

const saved = (identifier: string, more: Partial<LibraryItem> = {}): LibraryItem => ({
  identifier,
  title: `Title of ${identifier}`,
  mediatype: MediaType.Movies,
  publicdate: '2020-01-01',
  notes: '',
  tags: [],
  collections: [],
  addedAt: 1,
  ...more,
});
const terms = (interests: ReturnType<typeof findInterests>) =>
  interests.map(({ kind, term }) => `${kind} ${term}`);

describe('what the library says about a taste', () => {
  it('finds creators, own tags and the topics that several finds share', () => {
    const items = [
      saved('general', { creator: ['Buster Keaton', 'Unknown'], tags: ['Movie night'] }),
      saved('cops', { creator: 'Buster Keaton' }),
      saved('nosferatu', { creator: 'F. W. Murnau' }),
    ];
    const topics = new Map([
      ['general', ['Silent', 'Comedy', 'Buster Keaton', 'Movies']],
      ['cops', ['silent; Slapstick', 'Movies']],
      ['nosferatu', ['Horror']],
    ]);
    const found = findInterests(items, topics, ' trains ');
    expect(terms(found)).toEqual([
      'search trains',
      'creator Buster Keaton',
      'tag Movie night',
      'creator F. W. Murnau',
      'topic Silent',
    ]);
    expect(found[1]).toMatchObject({ count: 2, example: 'Title of general' });
  });

  it('counts a find once, however often it says the same', () => {
    const items = [saved('general', { tags: ['Horror', 'horror'] }), saved('cops')];
    const topics = new Map([
      ['general', ['Silent', 'silent']],
      ['cops', ['Comedy']],
    ]);
    expect(findInterests(items, topics)).toMatchObject([{ term: 'Horror', count: 1 }]);
  });

  it('takes up the last search only if it is new and in plain words', () => {
    const items = [saved('general', { tags: ['Horror'] })];
    const after = (search: string) => findInterests(items, new Map(), search);
    expect(terms(after('horror'))).toEqual(['tag Horror']);
    expect(terms(after('creator:("Buster Keaton")'))).toEqual(['tag Horror']);
    expect(terms(after(' ?! '))).toEqual(['tag Horror']);
    const [trains] = after('Steam trains: (1920s)');
    expect(queryOf(trains)).toBe(
      '(subject:(steam trains 1920s) OR title:(steam trains 1920s)) AND NOT mediatype:collection AND NOT (title:NSDAP OR subject:(NSDAP OR "nazi propaganda"))',
    );
  });

  it('chooses at most two of a kind, and five in all', () => {
    const items = ['a', 'b', 'c'].map((name) =>
      saved(name, { creator: `Maker ${name}`, tags: [`tag ${name}`] }),
    );
    const chosen = chooseInterests(findInterests(items, new Map(), 'trains'));
    expect(chosen.filter((key) => key.startsWith('creator:'))).toHaveLength(2);
    expect(chosen.filter((key) => key.startsWith('tag:'))).toHaveLength(2);
    expect(chosen).toHaveLength(5);
  });

  it('keeps quotation marks in a name from breaking the search', () => {
    const interest = { key: '', kind: 'creator', term: 'Al "Fuzzy" St. John', count: 1 } as const;
    expect(searchFor(interest)).toBe('creator:("Al \\"Fuzzy\\" St. John")');
    expect(queryOf(interest)).toBe(`${searchFor(interest)} AND NOT mediatype:collection`);
  });

  it('looks for concerts too if the saved finds are audio', () => {
    const [live] = findInterests(
      [saved('gd77', { tags: ['Live'], mediatype: MediaType.Audio })],
      new Map(),
    );
    expect(queryOf(live)).toContain('AND mediatype:(audio OR etree)');
  });

  it('takes a tag at its word, whatever signs are in it', () => {
    const search = (term: string) => searchFor({ key: '', kind: 'tag', term, count: 1 });
    expect(search('Favorites :)')).toBe('"Favorites :)"');
    expect(search('NOT now')).toBe('"NOT now"');
    expect(search('silent-film')).toBe('silent-film');
    expect(search('Schöne Filme')).toBe('Schöne Filme');
  });

  it('suggests films for a tag on films, and no propaganda unless it was the topic', () => {
    const items = [
      saved('general', { tags: ['Silent'] }),
      saved('cops', { tags: ['silent', 'Propaganda'] }),
    ];
    const [silent, propaganda] = findInterests(items, new Map());
    expect(queryOf(silent)).toContain('AND mediatype:(movies) AND NOT (title:NSDAP');
    expect(queryOf(propaganda)).toMatch(/mediatype:\(movies\)$/);
    expect(searchFor(silent)).toBe('Silent');
    expect([...mediaTypesOf(silent)]).toEqual(['movies']);
    expect(mediaTypesOf({ ...silent, kind: 'creator' }).size).toBe(0);
  });
});

const store = getDefaultStore();
const answers = vi.fn<(query: string) => Record<string, unknown>[]>();
const open = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ForYouView />
    </QueryClientProvider>,
  );
const askedFor = () => answers.mock.calls.map(([query]) => query);

describe('the view', () => {
  beforeEach(() => {
    answers.mockReset().mockReturnValue([]);
    vi.stubGlobal(
      'fetch',
      vi.fn(async (address: string) => {
        const query = new URL(address, 'https://archive.org').searchParams.get('q') ?? '';
        const docs = answers(query);
        return new Response(
          JSON.stringify({ response: { numFound: docs.length, start: 0, docs } }),
        );
      }),
    );
    store.set(pickedInterestsAtom, null);
    store.set(searchHistoryAtom, []);
    store.set(libraryItemsAtom, { general: saved('general', { creator: 'Buster Keaton' }) });
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('gives a reason, and leaves out what is saved already', async () => {
    answers.mockReturnValue([
      { identifier: 'general', title: 'The General', mediatype: 'movies' },
      { identifier: 'goat', title: 'The Goat', mediatype: 'movies' },
    ]);
    open();
    expect(await screen.findByText('The Goat')).toBeTruthy();
    expect(screen.queryByText('The General')).toBeNull();
    expect(screen.getByText('forYou:reason.creator 1 Title of general')).toBeTruthy();
    expect(askedFor()).toEqual([
      expect.stringMatching(/^creator:\("Buster Keaton"\) AND NOT mediatype:collection AND NOT /),
    ]);
  });

  it('says so if everything is saved already, and still leads to all of it', async () => {
    answers.mockReturnValue([{ identifier: 'general', title: 'The General', mediatype: 'movies' }]);
    open();
    expect(await screen.findByText('forYou:nothingNew')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'common:shelf.showAll' })).toBeTruthy();
  });

  it('puts finds from collections that somebody looks after first', async () => {
    answers.mockReturnValue([
      { identifier: 'a', title: 'Unknown source', mediatype: 'movies', collection: ['somewhere'] },
      { identifier: 'b', title: 'Looked after', mediatype: 'movies', collection: ['silent_films'] },
    ]);
    open();
    await screen.findByText('Looked after');
    const titles = screen.getAllByRole('article').map((card) => card.textContent ?? '');
    expect(titles.map((text) => text.includes('Looked after'))).toEqual([true, false]);
  });

  it('fills up with other finds if most of the looked-after ones are saved already', async () => {
    const names = ['a', 'b', 'c', 'd', 'e', 'f'];
    const looked = names.map((name) => saved(name, { creator: 'Buster Keaton' }));
    store.set(libraryItemsAtom, Object.fromEntries(looked.map((one) => [one.identifier, one])));
    answers.mockImplementation((query) =>
      query.startsWith('creator:')
        ? [
            ...looked.map((one) => ({ ...one, collection: ['silent_films'] })),
            { identifier: 'x', title: 'Unknown source', mediatype: 'movies', collection: ['here'] },
          ]
        : [],
    );
    open();
    expect(await screen.findByText('Unknown source')).toBeTruthy();
  });

  it('does not call finds saved if there are none at all, and leads to the open uploads', async () => {
    open();
    expect(await screen.findByText('forYou:nothingFound')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'common:shelf.showAll' })).toBeTruthy();
    expect(screen.queryByText('forYou:nothingNew')).toBeNull();
  });

  it('asks for nothing that was taken out, and remembers it', async () => {
    open();
    const clue = screen.getByRole('button', { name: 'forYou:clue.creator Buster Keaton' });
    expect(clue.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(clue);
    expect(clue.getAttribute('aria-pressed')).toBe('false');
    expect(screen.queryByRole('heading', { name: /forYou:shelf/ })).toBeNull();
    expect(store.get(pickedInterestsAtom)).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'forYou:letAppChoose' }));
    expect(clue.getAttribute('aria-pressed')).toBe('true');
    expect(store.get(pickedInterestsAtom)).toBeNull();
  });

  it('asks once for the topics of all finds together', async () => {
    store.set(libraryItemsAtom, {
      general: saved('general', { addedAt: 2 }),
      cops: saved('cops'),
    });
    answers.mockImplementation((query) =>
      query.startsWith('identifier:')
        ? [
            { identifier: 'general', subject: ['Silent'] },
            { identifier: 'cops', subject: 'Silent' },
          ]
        : [],
    );
    open();
    expect(await screen.findByRole('button', { name: 'forYou:clue.topic Silent' })).toBeTruthy();
    await waitFor(() =>
      expect(askedFor()).toEqual([
        'identifier:("general" OR "cops")',
        expect.stringMatching(/^subject:\("Silent"\) AND mediatype:\(movies\)/),
      ]),
    );
  });

  const twoWithoutNames = { general: saved('general', { addedAt: 2 }), cops: saved('cops') };

  it('waits for the topics before it says that nothing is known', async () => {
    store.set(libraryItemsAtom, twoWithoutNames);
    open();
    expect(screen.queryByText('forYou:empty.title')).toBeNull();
    expect(await screen.findByText('forYou:empty.title')).toBeTruthy();
  });

  it('says so if the topics could not be loaded, and tries again', async () => {
    store.set(libraryItemsAtom, twoWithoutNames);
    vi.mocked(fetch).mockResolvedValueOnce(new Response('', { status: 403 }));
    open();
    expect(await screen.findByText('common:loadFailed')).toBeTruthy();
    expect(screen.queryByText('forYou:empty.title')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'common:retry' }));
    expect(await screen.findByText('forYou:empty.title')).toBeTruthy();
  });

  it('says so too if there are other suggestions', async () => {
    store.set(libraryItemsAtom, {
      ...twoWithoutNames,
      goat: saved('goat', { creator: 'Buster Keaton' }),
    });
    vi.mocked(fetch).mockImplementation(async (address) =>
      String(address).includes('identifier')
        ? new Response('', { status: 403 })
        : new Response(JSON.stringify({ response: { numFound: 0, start: 0, docs: [] } })),
    );
    open();
    expect(await screen.findByText('common:loadFailed')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'forYou:clue.creator Buster Keaton' })).toBeTruthy();
  });

  it('keeps a chosen topic if something else changes before the topics are there', () => {
    store.set(libraryItemsAtom, {
      ...twoWithoutNames,
      goat: saved('goat', { creator: 'Buster Keaton' }),
    });
    store.set(pickedInterestsAtom, ['topic:silent', 'tag:gone']);
    open();
    fireEvent.click(screen.getByRole('button', { name: 'forYou:clue.creator Buster Keaton' }));
    expect(store.get(pickedInterestsAtom)).toEqual(['topic:silent', 'creator:buster keaton']);
  });

  it('explains what to do while nothing is known, without asking the archive', () => {
    store.set(libraryItemsAtom, {});
    open();
    expect(screen.getByText('forYou:empty.title')).toBeTruthy();
    expect(askedFor()).toEqual([]);
  });
});
