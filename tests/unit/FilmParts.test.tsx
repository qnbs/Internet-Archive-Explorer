import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FilmParts } from '@/components/detail/FilmParts';
import { ItemStage } from '@/components/detail/ItemStage';
import { ItemDetailProvider, useItemDetailContext } from '@/contexts/ItemDetailContext';
import { filmToStartAtom, saveProgressAtom } from '@/store/progress';
import { defaultSettings, settingsAtom } from '@/store/settings';
import {
  type ArchiveFile,
  type ArchiveItemSummary,
  type ArchiveMetadata,
  MediaType,
} from '@/types';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      [key.split('.').pop(), ...Object.values(values ?? {})].join(' '),
    language: 'en',
  }),
}));
vi.mock('@/services/archiveService', () => ({ getItemMetadata: vi.fn(), getSubtitles: vi.fn() }));
vi.mock('@/store/i18n', async (original) => ({
  ...(await original<typeof import('@/store/i18n')>()),
  loadAreaTexts: vi.fn().mockResolvedValue(undefined),
}));
const { getItemMetadata, getSubtitles } = await import('@/services/archiveService');

const CUE = 'WEBVTT\n\n00:01.000 --> 00:02.000\nHello';

const series: ArchiveItemSummary = {
  identifier: 'series',
  title: 'Series',
  publicdate: '2020-06-01',
  mediatype: MediaType.Movies,
};

const ActiveTab = () => <p>tab: {useItemDetailContext().activeTab}</p>;

const nameOf = (index: number) => `Series ${index + 1} Part ${'ab'[index % 2]}`;
const formatOf = (name: string) => {
  if (name.endsWith('.srt')) return 'SubRip';
  return name.includes('_512kb') ? '512Kb MPEG4' : 'h.264';
};
const file = (name: string, height?: string) => ({
  name,
  source: 'original',
  format: formatOf(name),
  height,
});

const openSeries = async (count: number, more: ArchiveFile[] = []) => {
  const films = Array.from({ length: count }, (_, index) => file(`${nameOf(index)}.mp4`, '480'));
  vi.mocked(getItemMetadata).mockResolvedValue({
    metadata: { ...series },
    files: [...films, ...more],
  } as ArchiveMetadata);
  const opened = renderDetails();
  await screen.findAllByRole('listitem');
  return Object.assign(opened.container.querySelector('video') as HTMLVideoElement, opened);
};

const renderDetails = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { container, unmount } = render(
    <QueryClientProvider client={client}>
      <ItemDetailProvider item={series}>
        <ItemStage />
        <FilmParts />
        <ActiveTab />
      </ItemDetailProvider>
    </QueryClientProvider>,
  );
  return { container, unmount, client };
};

const WAIT = { timeout: 15_000 };
const textTrack = { mode: 'disabled' };
const textTracks = new EventTarget();

/** jsdom knows neither the length nor whether something is running. */
const playToEnd = (video: HTMLVideoElement) => {
  Object.defineProperty(video, 'duration', { value: 1500, configurable: true });
  Object.defineProperty(video, 'paused', { value: false, configurable: true });
  fireEvent.loadedMetadata(video);
  video.currentTime = 1500;
  fireEvent.ended(video);
};

const partOf = (video: HTMLVideoElement) => /Series%20(\d+)/.exec(video.src)?.[1];

describe('FilmParts', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
    // Neither does it know text tracks.
    textTrack.mode = 'disabled';
    Object.defineProperty(HTMLTrackElement.prototype, 'track', {
      value: textTrack,
      configurable: true,
    });
    Object.defineProperty(HTMLMediaElement.prototype, 'textTracks', {
      value: textTracks,
      configurable: true,
    });
    // jsdom plays nothing, so the events come from here.
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function (
      this: HTMLMediaElement,
    ) {
      fireEvent.play(this);
    });
    getDefaultStore().set(settingsAtom, { ...defaultSettings, autoplayMedia: false });
    // The places of the test before.
    localStorage.clear();
    getDefaultStore().set(saveProgressAtom, {
      identifier: 'other',
      file: 'other.mp4',
      position: 100,
      length: 1500,
      isFinished: false,
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    getDefaultStore().set(settingsAtom, defaultSettings);
  });

  it('opens a series with its parts, and waits after the end of one', async () => {
    const video = await openSeries(3);
    expect(screen.getByRole('status').textContent).toBe('');
    expect(screen.getByText('tab: parts')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /^common:play: 2 Part b/ }));
    expect(partOf(video)).toBe('2');
    expect(
      screen.getByRole('button', { name: /^common:pause: 2 Part b.*partPlaying/ }),
    ).toBeTruthy();

    playToEnd(video);
    expect(partOf(video)).toBe('2');
    expect(screen.getByText('partEnded')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^common:play: 2 Part b.*partSeen/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'nextPart 3 Part a' }));
    expect(partOf(video)).toBe('3');
    expect(screen.queryByText('partEnded')).toBeNull();

    playToEnd(video);
    expect(screen.queryByRole('button', { name: /^nextPart/ })).toBeNull();
  });

  it('goes on by itself only if the settings say so', async () => {
    getDefaultStore().set(settingsAtom, { ...defaultSettings, autoplayMedia: true });
    const video = await openSeries(3);
    // This setting also starts the first one.
    await screen.findByRole('button', { name: /^common:pause: 1 Part a/ });
    playToEnd(video);
    expect(partOf(video)).toBe('2');
    expect(
      screen.getByRole('button', { name: /^common:pause: 2 Part b.*partPlaying/ }),
    ).toBeTruthy();
  });

  it('shows twenty parts at first, and always the one that is on', async () => {
    const video = await openSeries(39);
    expect(screen.getAllByRole('listitem')).toHaveLength(20);
    fireEvent.click(screen.getByRole('button', { name: 'allParts 39' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(39);
    fireEvent.click(screen.getByRole('button', { name: /^common:play: 30 Part/ }));
    expect(partOf(video)).toBe('30');
    fireEvent.click(screen.getByRole('button', { name: 'fewerParts' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(30);
  });

  it('keeps the subtitles for the next part and gives their address back at the end', async () => {
    let count = 0;
    const createObjectURL = vi.fn(() => `blob:${(count += 1)}`);
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    vi.mocked(getSubtitles).mockImplementation(async (_, name) => `${CUE} ${name}`);
    const video = await openSeries(3, [
      file(`${nameOf(0)}.de.srt`),
      file(`${nameOf(0)}.asr.srt`),
      file(`${nameOf(1)}.de.srt`),
    ]);
    fireEvent.click(screen.getByRole('button', { name: /^common:play: 1 Part a/ }));
    expect(getSubtitles).not.toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText('subtitles'));
    fireEvent.click(screen.getByRole('button', { name: 'German' }));
    await waitFor(() => expect(video.querySelector('track')?.src).toBe('blob:1'));
    expect(video.querySelector('track')?.srclang).toBe('de');

    fireEvent.click(screen.getByRole('button', { name: /^common:play: 2 Part b/ }));
    await waitFor(() => expect(video.querySelector('track')?.src).toBe('blob:2'));
    expect(vi.mocked(getSubtitles).mock.calls.map(([, name]) => name)).toEqual([
      'Series 1 Part a.de.srt',
      'Series 2 Part b.de.srt',
    ]);
    // This one has none.
    fireEvent.click(screen.getByRole('button', { name: /^common:play: 3 Part a/ }));
    expect(video.querySelector('track')).toBeNull();
    expect(screen.queryByLabelText('subtitles')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^common:play: 1 Part a/ }));
    await waitFor(() => expect(video.querySelector('track')?.src).toBe('blob:3'));
    video.unmount();
    expect(revokeObjectURL.mock.calls.flat()).toEqual(['blob:1', 'blob:2', 'blob:3']);
  });

  it('follows the menu of the film when that switches the subtitles', async () => {
    Object.assign(URL, { createObjectURL: () => 'blob:1', revokeObjectURL: vi.fn() });
    vi.mocked(getSubtitles).mockResolvedValue(CUE);
    const video = await openSeries(2, [file(`${nameOf(0)}.de.srt`)]);
    fireEvent.click(screen.getByRole('button', { name: /^common:play: 1 Part a/ }));
    fireEvent.click(screen.getByLabelText('subtitles'));
    fireEvent.click(screen.getByRole('button', { name: 'German' }));
    await waitFor(() => expect(textTrack.mode).toBe('showing'));

    const switchInFilm = (mode: string) => {
      textTrack.mode = mode;
      act(() => void textTracks.dispatchEvent(new Event('change')));
    };
    const field = screen.getByLabelText<HTMLButtonElement>('subtitles');
    switchInFilm('disabled');
    expect(field.value).toBe('');
    // It stays, so that the menu can switch it on again.
    expect(video.querySelector('track')).not.toBeNull();
    switchInFilm('showing');
    expect(field.value).toBe('Series 1 Part a.de.srt');
  });

  it('loads the very file that was chosen, also if two have the same language', async () => {
    Object.assign(URL, { createObjectURL: () => 'blob:1', revokeObjectURL: vi.fn() });
    vi.mocked(getSubtitles).mockClear().mockResolvedValue(CUE);
    await openSeries(2, [file(`${nameOf(0)}.English.srt`), file(`${nameOf(0)}.en.srt`)]);
    fireEvent.click(screen.getByRole('button', { name: /^common:play: 1 Part a/ }));
    fireEvent.click(screen.getByLabelText('subtitles'));
    fireEvent.click(screen.getByRole('button', { name: 'English (Series 1 Part a.English.srt)' }));
    await waitFor(() => expect(getSubtitles).toHaveBeenCalled());
    expect(vi.mocked(getSubtitles).mock.calls[0][1]).toBe('Series 1 Part a.English.srt');
  });

  it('says so if subtitles do not load, and tries again', async () => {
    vi.mocked(getSubtitles).mockRejectedValueOnce(new Error('offline'));
    await openSeries(2, [file(`${nameOf(0)}.asr.srt`)]);
    fireEvent.click(screen.getByRole('button', { name: /^common:play: 1 Part a/ }));
    fireEvent.click(screen.getByLabelText('subtitles'));
    fireEvent.click(screen.getByRole('button', { name: 'subtitlesOnlyAutomatic' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    vi.mocked(getSubtitles).mockResolvedValue(CUE);
    fireEvent.click(screen.getByRole('button', { name: 'common:retry' }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('plays from a line of its text, which loads only once it is opened', async () => {
    vi.mocked(getSubtitles)
      .mockClear()
      .mockImplementation(
        async (_, name) => `${CUE} ${name}\n\n02:00.500 --> 02:03.000\nGood night`,
      );
    const video = await openSeries(2, [file(`${nameOf(0)}.asr.srt`)]);
    Object.defineProperty(video, 'readyState', { configurable: true, value: 4 });
    fireEvent.click(screen.getByRole('button', { name: /^common:play: 1 Part a/ }));
    const button = screen.getByRole('button', { name: 'filmText' });
    expect(getSubtitles).not.toHaveBeenCalled();
    fireEvent.click(button);
    const line = await screen.findByRole('button', { name: /playFrom 02:00 Good/ }, WAIT);
    fireEvent.click(line);
    expect(video.currentTime).toBe(120.5);
    expect(video.play).toHaveBeenCalled();
    fireEvent(video, new Event('timeupdate'));
    expect(line.getAttribute('aria-current')).toBe('true');
    fireEvent.click(button);
    expect(screen.queryByRole('searchbox')).toBeNull();
    // The other part has no text, so nothing offers one.
    fireEvent.click(screen.getByRole('button', { name: /^common:play: 2 Part b/ }));
    expect(screen.queryByRole('button', { name: 'filmText' })).toBeNull();
  });

  it('goes to the line and not to the last place if the film has not loaded yet', async () => {
    vi.mocked(getSubtitles).mockResolvedValue(`${CUE}\n\n02:00.500 --> 02:03.000\nGood night`);
    const own = { identifier: 'series', file: `${nameOf(0)}.mp4` };
    getDefaultStore().set(saveProgressAtom, {
      ...own,
      position: 700,
      length: 1500,
      isFinished: false,
    });
    const video = await openSeries(2, [file(`${nameOf(0)}.asr.srt`)]);
    fireEvent.click(screen.getByRole('button', { name: /^common:play: 1 Part a/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'filmText' }));
    fireEvent.click(await screen.findByRole('button', { name: /playFrom 02:00 Good/ }, WAIT));
    Object.defineProperty(video, 'paused', { value: false, configurable: true });
    fireEvent.loadedMetadata(video);
    expect(video.currentTime).toBe(120.5);
  });

  it('keeps the place if the size changes twice before the film has loaded', async () => {
    const video = await openSeries(2, [file(`${nameOf(0)}_512kb.mp4`, '240')]);
    fireEvent.click(screen.getByRole('button', { name: /^common:play: 1 Part a/ }));
    video.currentTime = 42;
    video.playbackRate = 1.5;
    const pick = (size: string) => {
      fireEvent.click(screen.getByLabelText('quality'));
      fireEvent.click(screen.getByRole('button', { name: size }));
    };
    pick('240p');
    // The new file is still loading, and the element starts from zero.
    video.currentTime = 0;
    video.playbackRate = 1;
    pick('480p');
    fireEvent.loadedMetadata(video);
    expect([video.currentTime, video.playbackRate]).toEqual([42, 1.5]);
  });

  it('says so if the file of the subtitles holds none', async () => {
    vi.mocked(getSubtitles).mockResolvedValue('<html>Not found</html>');
    await openSeries(2, [file(`${nameOf(0)}.de.srt`)]);
    fireEvent.click(screen.getByRole('button', { name: /^common:play: 1 Part a/ }));
    fireEvent.click(screen.getByLabelText('subtitles'));
    fireEvent.click(screen.getByRole('button', { name: 'German' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
  });

  it('goes on at the same place in another size', async () => {
    const video = await openSeries(2, [file(`${nameOf(0)}_512kb.mp4`, '240')]);
    fireEvent.click(screen.getByRole('button', { name: /^common:play: 1 Part a/ }));
    Object.defineProperty(video, 'paused', { value: false, configurable: true });
    video.currentTime = 42;
    video.playbackRate = 1.5;
    fireEvent.click(screen.getByLabelText('quality'));
    fireEvent.click(screen.getByRole('button', { name: '240p' }));
    expect(video.src).toContain('Part%20a_512kb.mp4');
    expect(screen.getByRole('button', { name: /^common:pause: 1 Part a/ })).toBeTruthy();
    video.currentTime = 0;
    video.playbackRate = 1;
    fireEvent.loadedMetadata(video);
    expect([video.currentTime, video.playbackRate]).toEqual([42, 1.5]);

    // Another part starts from its beginning, also if it has no small version.
    fireEvent.click(screen.getByRole('button', { name: /^common:play: 2 Part b/ }));
    video.currentTime = 0;
    fireEvent.loadedMetadata(video);
    expect(video.currentTime).toBe(0);
    expect(video.src).toContain('2%20Part%20b.mp4');
  });

  it('starts by itself when somebody wants to go on, but only this one time', async () => {
    const store = getDefaultStore();
    store.set(filmToStartAtom, 'series');
    // Closed again before the film was there.
    vi.mocked(getItemMetadata).mockReturnValue(new Promise(() => undefined));
    renderDetails().unmount();
    expect(store.get(filmToStartAtom)).toBeNull();

    store.set(filmToStartAtom, 'series');
    await openSeries(3);
    await screen.findByRole('button', { name: /^common:pause: 1 Part a/ });
  });

  it('stays with its part when the archive sends a newer record', async () => {
    const video = await openSeries(3);
    playToEnd(video);
    const key = ['metadata', 'series'];
    const record = video.client.getQueryData<ArchiveMetadata>(key);
    await act(async () => {
      video.client.setQueryData(key, { ...record, item_size: 7 });
      // The answer reaches the page a moment later.
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(partOf(video)).toBe('1');
  });

  it('does not forget the place if the size changes before the start', async () => {
    getDefaultStore().set(saveProgressAtom, {
      identifier: 'series',
      file: `${nameOf(0)}.mp4`,
      position: 305,
      length: 1500,
      isFinished: false,
    });
    const video = await openSeries(2, [file(`${nameOf(0)}_512kb.mp4`, '240')]);
    let time = 0;
    let hasJumped = false;
    Object.defineProperty(video, 'currentTime', {
      get: () => time,
      set: (next: number) => {
        time = next;
        hasJumped = true;
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /^common:play: 1 Part a/ }));
    fireEvent.click(screen.getByLabelText('quality'));
    fireEvent.click(screen.getByRole('button', { name: '240p' }));
    fireEvent.loadedMetadata(video);
    // Browsers tell about every jump a moment later, also about one to the same place.
    if (hasJumped) fireEvent.seeking(video);
    Object.defineProperty(video, 'paused', { value: false, configurable: true });
    fireEvent.play(video);
    expect(video.currentTime).toBe(300);
  });

  it('opens with the part that was on, goes on at its place, and knows the seen ones', async () => {
    const store = getDefaultStore();
    const own = { identifier: 'series', length: 1500 };
    store.set(saveProgressAtom, {
      ...own,
      file: `${nameOf(0)}.mp4`,
      position: 1500,
      isFinished: true,
    });
    store.set(saveProgressAtom, {
      ...own,
      file: `${nameOf(1)}.mp4`,
      position: 305,
      isFinished: false,
    });
    const video = await openSeries(3);
    expect(partOf(video)).toBe('2');
    expect(screen.getByRole('button', { name: /1 Part a.*partSeen/ })).toBeTruthy();
    // Opening the details alone loads nothing from the middle.
    fireEvent.loadedMetadata(video);
    expect(video.currentTime).toBe(0);
    Object.defineProperty(video, 'paused', { value: false, configurable: true });
    fireEvent.play(video);
    expect(video.currentTime).toBe(300);
  });
});
