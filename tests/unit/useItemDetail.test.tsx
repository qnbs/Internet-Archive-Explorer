import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useItemDetail } from '@/hooks/useItemDetail';
import { clearPlaylistAtom, currentTrackAtom, playItemAtom } from '@/store/audioPlayer';
import { defaultSettings, settingsAtom } from '@/store/settings';
import type { ArchiveItemSummary, ArchiveMetadata } from '@/types';
import { MediaType } from '@/types';

vi.mock('@/services/archiveService', () => ({
  getItemMetadata: vi.fn(),
  getItemPlainText: vi.fn(),
}));

const { getItemMetadata, getItemPlainText } = await import('@/services/archiveService');

const textItem: ArchiveItemSummary = {
  identifier: 'text-1',
  title: 'Text work',
  publicdate: '2019-01-01',
  mediatype: MediaType.Texts,
};

const mockMetadata: ArchiveMetadata = {
  metadata: {
    identifier: 'text-1',
    title: 'Text work',
    publicdate: '2019-01-01',
    mediatype: MediaType.Texts,
  },
  files: [],
};

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
}

describe('useItemDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getDefaultStore().set(settingsAtom, {
      ...defaultSettings,
      enableAiFeatures: true,
      defaultDetailTabAll: 'description',
    });
    vi.mocked(getItemMetadata).mockResolvedValue(mockMetadata);
    vi.mocked(getItemPlainText).mockResolvedValue('chapter one');
  });

  it('uses settings default tab for text items when AI is enabled', () => {
    const { result } = renderHook(() => useItemDetail(textItem), {
      wrapper: createWrapper(),
    });
    expect(result.current.activeTab).toBe('description');
  });

  it('opens the tab from the settings', () => {
    getDefaultStore().set(settingsAtom, {
      ...defaultSettings,
      defaultDetailTabAll: 'files',
    });
    const { result } = renderHook(() => useItemDetail(textItem), {
      wrapper: createWrapper(),
    });
    expect(result.current.activeTab).toBe('files');
  });

  it('loads metadata and exposes plain text only on AI tab', async () => {
    getDefaultStore().set(settingsAtom, {
      ...defaultSettings,
      defaultDetailTabAll: 'description',
    });
    const { result } = renderHook(() => useItemDetail(textItem), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.metadata).not.toBeNull());
    expect(getItemPlainText).not.toHaveBeenCalled();

    act(() => {
      result.current.setActiveTab('ai');
    });

    await waitFor(() => expect(result.current.plainText).toBe('chapter one'));
    expect(getItemPlainText).toHaveBeenCalledWith(
      'text-1',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('shows a readable text instead of the raw error', async () => {
    vi.mocked(getItemMetadata).mockRejectedValue(new Error('metadata failed'));
    const { result } = renderHook(() => useItemDetail(textItem), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.error).toBe('common:error'));
  });

  it('does not start a file again that was paused right away', async () => {
    getDefaultStore().set(settingsAtom, { ...defaultSettings, autoplayMedia: true });
    vi.mocked(getItemMetadata).mockResolvedValue({
      ...mockMetadata,
      files: [{ name: 'film.mp4', format: 'h.264' }],
    } as ArchiveMetadata);
    const play = vi.fn().mockResolvedValue(undefined);
    const film = { ...textItem, mediatype: MediaType.Movies };
    const { result } = renderHook(() => useItemDetail(film), { wrapper: createWrapper() });
    Object.assign(result.current.mediaRef, { current: { play } });

    await waitFor(() => expect(result.current.playableMedia).not.toBeNull());
    act(() => {
      result.current.mediaEventListeners.onPlay();
    });
    act(() => {
      result.current.mediaEventListeners.onPause();
    });
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(play).not.toHaveBeenCalled();
  });

  it('does not start by itself if something else has just begun', async () => {
    const store = getDefaultStore();
    store.set(settingsAtom, { ...defaultSettings, autoplayMedia: true });
    vi.mocked(getItemMetadata).mockResolvedValue({
      ...mockMetadata,
      files: [{ name: 'song.mp3', format: 'VBR MP3' }],
    } as ArchiveMetadata);
    const song = { ...textItem, mediatype: MediaType.Audio };
    const other = { ...song, identifier: 'other' };
    const { result } = renderHook(() => useItemDetail(song), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.playableMedia).not.toBeNull());
    act(
      () => void store.set(playItemAtom, other, [{ name: 'o.mp3', format: 'VBR MP3', source: '' }]),
    );

    await act(() => new Promise((resolve) => setTimeout(resolve, 200)));
    expect(store.get(currentTrackAtom)?.identifier).toBe('other');
    store.set(clearPlaylistAtom);
  });

  it('does not start by itself over a sound that began while the find was loading', async () => {
    const store = getDefaultStore();
    store.set(settingsAtom, { ...defaultSettings, autoplayMedia: true });
    let answer!: (metadata: ArchiveMetadata) => void;
    vi.mocked(getItemMetadata).mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    const song = { ...textItem, mediatype: MediaType.Audio };
    const { result } = renderHook(() => useItemDetail(song), { wrapper: createWrapper() });
    act(
      () =>
        void store.set(playItemAtom, { ...song, identifier: 'other' }, [
          { name: 'o.mp3', format: 'VBR MP3', source: '' },
        ]),
    );
    answer({ ...mockMetadata, files: [{ name: 'song.mp3', format: 'VBR MP3', source: '' }] });
    await waitFor(() => expect(result.current.playableMedia).not.toBeNull());

    await act(() => new Promise((resolve) => setTimeout(resolve, 200)));
    expect(store.get(currentTrackAtom)?.identifier).toBe('other');
    store.set(clearPlaylistAtom);
  });

  it('starts a recording in the player of the app by itself if the settings say so', async () => {
    getDefaultStore().set(settingsAtom, { ...defaultSettings, autoplayMedia: true });
    vi.mocked(getItemMetadata).mockResolvedValue({
      ...mockMetadata,
      files: [{ name: 'song.mp3', format: 'VBR MP3' }],
    } as ArchiveMetadata);
    const song = { ...textItem, mediatype: MediaType.Audio };
    const { result } = renderHook(() => useItemDetail(song), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isPlaying).toBe(true));
    expect(result.current.isInPlayer).toBe(true);
    act(() => result.current.handlePlayPause());
    expect(result.current.isPlaying).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(result.current.isPlaying).toBe(false);
  });
});
