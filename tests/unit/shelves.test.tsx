import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/contexts/ToastContext';
import AudiothekView from '@/pages/AudiothekView';
import ImagesHubView from '@/pages/ImagesHubView';
import VideothekView from '@/pages/VideothekView';
import { getItemMetadata, searchArchive } from '@/services/archiveService';
import { activeViewAtom, modalAtom } from '@/store/app';
import { isPlayingAtom, playlistAtom } from '@/store/audioPlayer';
import { facetsAtom } from '@/store/search';
import { settingsAtom } from '@/store/settings';
import { type ArchiveItemSummary, MediaType } from '@/types';
import {
  AUDIO_SHELVES,
  BOOK_SHELVES,
  FILM_SHELVES,
  findOfTheDay,
  IMAGE_SHELVES,
  type ShelfSource,
} from '@/utils/shelves';

vi.mock('@/services/archiveService', () => ({ searchArchive: vi.fn(), getItemMetadata: vi.fn() }));
vi.mock('@/services/searchCache', () => ({
  buildSearchCacheKey: () => 'key',
  getCachedSearchEntry: async () => undefined,
  setCachedSearchResult: async () => undefined,
}));
vi.mock('@/hooks/useLanguage', () => {
  const t = (key: string, values?: { title?: string }) =>
    values?.title ? `${key} ${values.title}` : key;
  return { useLanguage: () => ({ language: 'en', t }) };
});

const find = (mediatype: MediaType, title = 'Detour'): ArchiveItemSummary => ({
  identifier: title,
  title,
  publicdate: '',
  mediatype,
});
const answer = (...docs: ArchiveItemSummary[]) => ({
  response: { numFound: docs.length, start: 0, docs },
});

let store = createStore();
const show = (content: ReactNode) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <Provider store={store}>
        <ToastProvider>{content}</ToastProvider>
      </Provider>
    </QueryClientProvider>,
  );

beforeEach(() => {
  localStorage.clear();
  store = createStore();
  store.set(playlistAtom, []);
  vi.stubGlobal('IntersectionObserver', undefined);
  vi.mocked(searchArchive).mockReset();
});

describe('shelves of the archive', () => {
  it.each([...FILM_SHELVES, ...AUDIO_SHELVES, ...IMAGE_SHELVES, ...BOOK_SHELVES])(
    'asks for finds and never for folders: $key',
    ({ query }: ShelfSource) => {
      expect(query).toMatch(/mediatype:(movies|audio|etree|image|texts)/);
    },
  );

  it('spells the collections the way the archive does', () => {
    const spelled = [...FILM_SHELVES, ...AUDIO_SHELVES].map(({ collection }) => collection);
    expect(spelled).toContain('Film_Noir');
    expect(spelled).toContain('archiveofcontemporarymusic');
  });

  it('sorts new finds by date, not by views', () => {
    expect(FILM_SHELVES.find(({ key }) => key === 'newly_added')?.sorts).toEqual(['-publicdate']);
  });

  it('has a find for each day, and none for an empty shelf', () => {
    expect(findOfTheDay([find(MediaType.Movies)])?.title).toBe('Detour');
    expect(findOfTheDay([])).toBeUndefined();
  });

  it('keeps the find of the day when the archive sorts its answer in another way', () => {
    const finds = ['A', 'B', 'C', 'D', 'E'].map((title) => find(MediaType.Movies, title));
    expect(findOfTheDay([...finds.slice(1), finds[0]])).toBe(findOfTheDay(finds));
  });

  it('takes turns: within a month there are many different finds', () => {
    vi.useFakeTimers();
    const finds = [...'ABCDEFGHIJKLMNO'].map((title) => find(MediaType.Movies, title));
    const month = Array.from({ length: 30 }, (_, day) => {
      vi.setSystemTime(new Date(2027, 0, day + 1, 12));
      return findOfTheDay(finds)?.title;
    });
    vi.useRealTimers();
    expect(new Set(month).size).toBeGreaterThan(8);
  });
});

describe('areas made of shelves', () => {
  it('hides a shelf that the archive has emptied', async () => {
    vi.mocked(searchArchive).mockImplementation(async (query) =>
      query.includes('Film_Noir') ? answer(find(MediaType.Movies)) : answer(),
    );
    show(<VideothekView />);
    await screen.findByRole('region', { name: 'videothek:daily' });
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'videothek:collections.comedy' })).toBeNull(),
    );
    expect(screen.getByRole('region', { name: 'videothek:collections.film_noir' })).toBeTruthy();
  });

  it('leads from a shelf to all finds of its collection', async () => {
    vi.mocked(searchArchive).mockResolvedValue(answer(find(MediaType.Image)));
    show(<ImagesHubView />);
    const [showAll] = await screen.findAllByRole('button', { name: 'common:shelf.showAllCount' });
    fireEvent.click(showAll);
    expect(store.get(facetsAtom).collection).toBe('metropolitanmuseumofart-gallery');
    expect(store.get(activeViewAtom)).toBe('explore');
  });

  it('opens the picture of the day', async () => {
    vi.mocked(searchArchive).mockResolvedValue(answer(find(MediaType.Image)));
    show(<ImagesHubView />);
    fireEvent.click(await screen.findByRole('button', { name: 'imagesHub:open' }));
    expect(store.get(modalAtom)).toMatchObject({ item: { title: 'Detour' } });
  });

  it('plays a recording on the shelf and puts another one in the queue', async () => {
    vi.mocked(searchArchive).mockResolvedValue(
      answer(find(MediaType.Audio, 'Emma'), find(MediaType.Audio, 'Dracula')),
    );
    vi.mocked(getItemMetadata).mockImplementation(async (identifier) => ({
      metadata: { ...find(MediaType.Audio, identifier) },
      files: [{ name: 'a.mp3', format: 'VBR MP3', source: 'original' }],
    }));
    show(<AudiothekView />);
    const [play] = await screen.findAllByRole('button', { name: 'audiothek:playItem Emma' });
    fireEvent.click(play);
    await waitFor(() => expect(store.get(isPlayingAtom)).toBe(true));
    fireEvent.click(screen.getAllByRole('button', { name: 'audiothek:queueItem Dracula' })[0]);
    await waitFor(() =>
      expect(store.get(playlistAtom).map(({ title }) => title)).toEqual(['Emma', 'Dracula']),
    );
  });

  it('says so if a shelf cannot be loaded, and offers another try', async () => {
    vi.mocked(searchArchive).mockRejectedValue(new Error('No connection'));
    show(<VideothekView />);
    // The film of the day stands above the shelves and says so as well.
    const places = FILM_SHELVES.length + 1;
    expect(await screen.findAllByText('common:error')).toHaveLength(places);
    expect(screen.getAllByRole('button', { name: 'common:retry' })).toHaveLength(places);
  });

  it.each([true, false])('keeps AI closed at the end, or leaves it out: %s', (isEnabled) => {
    vi.mocked(searchArchive).mockResolvedValue(answer(find(MediaType.Movies)));
    store.set(settingsAtom, { ...store.get(settingsAtom), enableAiFeatures: isEnabled });
    show(<VideothekView />);
    const corner = document.querySelector('details');
    expect(!!corner).toBe(isEnabled);
    expect(corner?.open ?? false).toBe(false);
  });
});
