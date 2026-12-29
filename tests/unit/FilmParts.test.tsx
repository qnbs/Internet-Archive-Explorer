import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FilmParts } from '@/components/detail/FilmParts';
import { ItemStage } from '@/components/detail/ItemStage';
import { ItemDetailProvider, useItemDetailContext } from '@/contexts/ItemDetailContext';
import { defaultSettings, settingsAtom } from '@/store/settings';
import { type ArchiveItemSummary, type ArchiveMetadata, MediaType } from '@/types';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      [key.split('.').pop(), ...Object.values(values ?? {})].join(' '),
    language: 'en',
  }),
}));
vi.mock('@/services/archiveService', () => ({ getItemMetadata: vi.fn() }));
const { getItemMetadata } = await import('@/services/archiveService');

const series: ArchiveItemSummary = {
  identifier: 'series',
  title: 'Series',
  publicdate: '2020-06-01',
  mediatype: MediaType.Movies,
};

const ActiveTab = () => <p>tab: {useItemDetailContext().activeTab}</p>;

const openSeries = async (count: number) => {
  vi.mocked(getItemMetadata).mockResolvedValue({
    metadata: { ...series },
    files: Array.from({ length: count }, (_, index) => ({
      name: `Series ${index + 1} Part ${'ab'[index % 2]}.mp4`,
      source: 'original',
      format: 'MPEG4',
    })),
  } as ArchiveMetadata);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { container } = render(
    <QueryClientProvider client={client}>
      <ItemDetailProvider item={series}>
        <ItemStage />
        <FilmParts />
        <ActiveTab />
      </ItemDetailProvider>
    </QueryClientProvider>,
  );
  await screen.findAllByRole('listitem');
  return container.querySelector('video') as HTMLVideoElement;
};

const partOf = (video: HTMLVideoElement) => /Series%20(\d+)/.exec(video.src)?.[1];

describe('FilmParts', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
    // jsdom plays nothing, so the events come from here.
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function (
      this: HTMLMediaElement,
    ) {
      fireEvent.play(this);
    });
    getDefaultStore().set(settingsAtom, { ...defaultSettings, autoplayMedia: false });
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

    fireEvent.ended(video);
    expect(partOf(video)).toBe('2');
    expect(screen.getByText('partEnded')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^common:play: 2 Part b.*partSeen/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'nextPart 3 Part a' }));
    expect(partOf(video)).toBe('3');
    expect(screen.queryByText('partEnded')).toBeNull();

    fireEvent.ended(video);
    expect(screen.queryByRole('button', { name: /^nextPart/ })).toBeNull();
  });

  it('goes on by itself only if the settings say so', async () => {
    getDefaultStore().set(settingsAtom, { ...defaultSettings, autoplayMedia: true });
    const video = await openSeries(3);
    fireEvent.click(screen.getByRole('button', { name: /^common:play: 1 Part a/ }));
    fireEvent.ended(video);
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
});
