import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import StartedShelf from '@/components/home/StartedShelf';
import { currentTrackAtom, isPlayingAtom } from '@/store/audioPlayer';
import { filmToStartAtom, progressAtom, saveProgressAtom } from '@/store/progress';
import type { ArchiveMetadata } from '@/types';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      [key.split('.').pop(), ...Object.values(values ?? {})].join(' '),
    language: 'en',
  }),
}));
vi.mock('@/services/archiveService', () => ({ getItemMetadata: vi.fn() }));
const { getItemMetadata } = await import('@/services/archiveService');

const RECORDS: Record<string, { mediatype: string; files: string[]; format: string }> = {
  book: { mediatype: 'audio', files: ['01 One.mp3', '02 Two.mp3'], format: 'VBR MP3' },
  series: { mediatype: 'movies', files: ['Show 1 Alpha.mp4', 'Show 2 Beta.mp4'], format: 'h.264' },
  texts: { mediatype: 'texts', files: ['Read.mp3'], format: 'VBR MP3' },
  film: { mediatype: 'movies', files: ['Film.mp4'], format: 'h.264' },
};
const recordOf = async (identifier: string) => {
  const { mediatype, files, format } = RECORDS[identifier.replace(/^seen-.*/, 'film')];
  return {
    metadata: { identifier, title: `The ${identifier}`, mediatype, publicdate: '2020' },
    files: files.map((name) => ({ name, format, source: 'original', length: '1800' })),
  } as unknown as ArchiveMetadata;
};

const place = (identifier: string, file: string, position = 600) => ({
  identifier,
  file,
  position,
  length: 1800,
  isFinished: position === 1800,
});

const openShelf = (...places: ReturnType<typeof place>[]) => {
  const store = createStore();
  let now = 1000;
  vi.spyOn(Date, 'now').mockImplementation(() => now++);
  for (const own of places) store.set(saveProgressAtom, own);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Provider store={store}>
        <StartedShelf />
      </Provider>
    </QueryClientProvider>,
  );
  return store;
};
const names = () =>
  screen.getAllByRole('article').map((card) => card.querySelector('[title]')?.textContent);

describe('StartedShelf', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    vi.mocked(getItemMetadata).mockReset().mockImplementation(recordOf);
  });

  it('shows what was begun, the last one first, with its part and what is left', async () => {
    openShelf(place('film', 'Film.mp4'), place('series', 'Show 1 Alpha.mp4', 1800));
    await screen.findAllByRole('article');
    expect(names()).toEqual(['The series', 'The film']);
    // The first part was finished, so it goes on with the second one.
    expect(screen.getByText('2 Beta')).toBeTruthy();
    const bars = screen.getAllByRole('progressbar');
    expect(bars.map((bar) => bar.getAttribute('aria-valuenow'))).toEqual(['0', '33']);
    expect(screen.getAllByText(/^left/).map((text) => text.textContent)).toEqual(['left 20:00']);
  });

  it('offers a finished film that somebody has begun again', async () => {
    openShelf(place('film', 'Film.mp4', 1800), place('film', 'Film.mp4', 300));
    expect(await screen.findByText('left 25:00')).toBeTruthy();
  });

  it('is not there when everything was finished', async () => {
    openShelf(place('film', 'Film.mp4', 1800));
    await waitFor(() => expect(screen.queryByRole('region')).toBeNull());
  });

  it('does not offer a part that was seen before, and looks further back instead', async () => {
    const seen = Array.from({ length: 13 }, (_, index) => place(`seen-${index}`, 'Film.mp4', 1800));
    openShelf(
      place('film', 'Film.mp4'),
      ...seen,
      place('series', 'Show 2 Beta.mp4', 1800),
      place('series', 'Show 1 Alpha.mp4', 1800),
    );
    await screen.findAllByRole('article');
    expect(names()).toEqual(['The film']);
  });

  it('plays a find of another kind that has sound', async () => {
    const store = openShelf(place('texts', 'Read.mp3'));
    fireEvent.click(await screen.findByRole('button', { name: 'title: The texts' }));
    await waitFor(() => expect(store.get(isPlayingAtom)).toBe(true));
    expect(store.get(filmToStartAtom)).toBeNull();
  });

  it('goes on with a recording at once, and with a film in its details', async () => {
    const store = openShelf(place('film', 'Film.mp4'), place('book', '02 Two.mp3'));
    fireEvent.click(await screen.findByRole('button', { name: 'title: The book' }));
    await waitFor(() => expect(store.get(isPlayingAtom)).toBe(true));
    expect(store.get(currentTrackAtom)?.fileName).toBe('02 Two.mp3');
    expect(screen.getByRole('button', { name: 'common:pause: The book' })).toBeTruthy();
    // Its files are known, so it starts within the click and without a second question.
    expect(getItemMetadata).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole('button', { name: 'title: The film' }));
    expect(store.get(filmToStartAtom)).toBe('film');
  });

  it('forgets a find when asked to, and the keyboard goes on with its neighbour', async () => {
    const store = openShelf(
      place('film', 'Film.mp4'),
      place('series', 'Show 1 Alpha.mp4'),
      place('book', '01 One.mp3'),
    );
    fireEvent.click(await screen.findByRole('button', { name: 'remove The series' }));
    expect(names()).toEqual(['The book', 'The film']);
    expect(document.activeElement?.closest('article')?.textContent).toContain('The film');
    expect(store.get(progressAtom).map(({ identifier }) => identifier)).toEqual(['book', 'film']);
  });

  it('keeps the order while something plays', async () => {
    const store = openShelf(place('film', 'Film.mp4'), place('book', '01 One.mp3'));
    await screen.findAllByRole('article');
    act(() => store.set(saveProgressAtom, place('film', 'Film.mp4', 700)));
    expect(names()).toEqual(['The book', 'The film']);
    expect(screen.getByText('left 18:20')).toBeTruthy();
  });

  it('leaves out one that does not load, and says so if none does', async () => {
    vi.mocked(getItemMetadata).mockImplementation(async (id) => {
      if (id === 'book') throw new Error('offline');
      return recordOf(id);
    });
    openShelf(place('film', 'Film.mp4'), place('book', '01 One.mp3'));
    await screen.findAllByRole('article');
    expect(names()).toEqual(['The film']);
    expect(await screen.findByText('incomplete')).toBeTruthy();
    vi.mocked(getItemMetadata).mockImplementation(recordOf);
    fireEvent.click(screen.getByRole('button', { name: 'common:retry' }));
    await waitFor(() => expect(names()).toEqual(['The book', 'The film']));
    expect(screen.queryByText('incomplete')).toBeNull();
  });

  it('costs only itself if its own file does not load', async () => {
    vi.doMock('@/components/home/StartedShelf', () => {
      throw new Error('gone');
    });
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const { GoOn } = await import('@/components/home/GoOn');
    const store = createStore();
    store.set(saveProgressAtom, place('film', 'Film.mp4'));
    render(
      <Provider store={store}>
        <GoOn />
        <p>the rest</p>
      </Provider>,
    );
    expect(await screen.findByText('description')).toBeTruthy();
    expect(screen.getByText('the rest')).toBeTruthy();
    vi.doUnmock('@/components/home/StartedShelf');
  });

  it('can be asked again without a connection', async () => {
    vi.mocked(getItemMetadata).mockRejectedValueOnce(new Error('offline'));
    openShelf(place('film', 'Film.mp4'));
    expect(await screen.findByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'common:retry' }));
    await screen.findAllByRole('article');
    expect(names()).toEqual(['The film']);
  });
});
