import { createStore } from 'jotai';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getItemMetadata } from '@/services/archiveService';
import {
  addToQueueAtom,
  clearPlaylistAtom,
  currentTrackAtom,
  currentTrackIndexAtom,
  isPlayingAtom,
  playItemAtom,
  playlistAtom,
  playTrackAtIndexAtom,
  removeFromPlaylistAtom,
} from '@/store/audioPlayer';
import { type ArchiveItemSummary, type ArchiveMetadata, MediaType } from '@/types';

vi.mock('@/services/archiveService', () => ({
  getItemMetadata: vi.fn(),
}));

const makeItem = (identifier: string, title = identifier): ArchiveItemSummary => ({
  identifier,
  title,
  creator: 'Archive Orchestra',
  publicdate: '2020-01-01T00:00:00Z',
  mediatype: MediaType.Audio,
});

const makeMetadata = (identifier: string, files: ArchiveMetadata['files']): ArchiveMetadata => ({
  metadata: {
    identifier,
    title: identifier,
    publicdate: '2020-01-01T00:00:00Z',
    mediatype: MediaType.Audio,
  },
  files,
});

describe('audioPlayer store', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('ignores stale playItemAtom resolutions so an earlier slow fetch cannot hijack playback', async () => {
    let resolveSlow!: (meta: ArchiveMetadata) => void;
    const slowPromise = new Promise<ArchiveMetadata>((resolve) => {
      resolveSlow = resolve;
    });

    vi.mocked(getItemMetadata).mockImplementation((id) => {
      if (id === 'slow-album') return slowPromise;
      return Promise.resolve(
        makeMetadata('fast-album', [{ name: 'fast.mp3', source: 'derivative', format: 'VBR MP3' }]),
      );
    });

    const store = createStore();
    const slowPlay = store.set(playItemAtom, makeItem('slow-album', 'Slow Album'));
    const fastPlay = store.set(playItemAtom, makeItem('fast-album', 'Fast Album'));
    await fastPlay;

    expect(store.get(currentTrackAtom)?.identifier).toBe('fast-album');
    expect(store.get(isPlayingAtom)).toBe(true);

    resolveSlow(
      makeMetadata('slow-album', [{ name: 'slow.mp3', source: 'derivative', format: 'VBR MP3' }]),
    );
    await slowPlay;

    expect(store.get(currentTrackAtom)?.identifier).toBe('fast-album');
    expect(store.get(playlistAtom).map((track) => track.identifier)).toEqual(['fast-album']);
  });

  it('keeps both items when two addToQueueAtom calls overlap concurrently', async () => {
    let resolveFirst!: (meta: ArchiveMetadata) => void;
    let resolveSecond!: (meta: ArchiveMetadata) => void;

    vi.mocked(getItemMetadata).mockImplementation((id) => {
      if (id === 'first') {
        return new Promise((resolve) => {
          resolveFirst = resolve;
        });
      }
      return new Promise((resolve) => {
        resolveSecond = resolve;
      });
    });

    const store = createStore();
    const p1 = store.set(addToQueueAtom, makeItem('first', 'First'));
    const p2 = store.set(addToQueueAtom, makeItem('second', 'Second'));

    resolveFirst(
      makeMetadata('first', [{ name: '01.mp3', source: 'derivative', format: 'VBR MP3' }]),
    );
    resolveSecond(
      makeMetadata('second', [{ name: '01.mp3', source: 'derivative', format: 'VBR MP3' }]),
    );
    await Promise.all([p1, p2]);

    expect(store.get(playlistAtom).map((track) => track.identifier)).toEqual(['first', 'second']);
  });

  it('queues all ordered tracks of a multi-track album and plays from the first track', async () => {
    vi.mocked(getItemMetadata).mockResolvedValue(
      makeMetadata('album-1', [
        {
          name: '02-second.mp3',
          source: 'derivative',
          format: 'VBR MP3',
          track: '2',
          title: 'Two',
        },
        { name: '01-first.mp3', source: 'derivative', format: 'VBR MP3', track: '1', title: 'One' },
      ]),
    );

    const store = createStore();
    await store.set(playItemAtom, makeItem('album-1', 'Full Album'));

    const playlist = store.get(playlistAtom);
    expect(playlist).toHaveLength(2);
    expect(playlist.map((track) => track.trackTitle)).toEqual(['One', 'Two']);
    expect(store.get(currentTrackIndexAtom)).toBe(0);
    expect(store.get(isPlayingAtom)).toBe(true);
  });

  it('starts playback when playTrackAtIndexAtom selects a paused track and adjusts index on removal', async () => {
    vi.mocked(getItemMetadata).mockResolvedValue(
      makeMetadata('album-2', [
        { name: '01.mp3', source: 'derivative', format: 'VBR MP3', track: '1', title: 'A' },
        { name: '02.mp3', source: 'derivative', format: 'VBR MP3', track: '2', title: 'B' },
      ]),
    );

    const store = createStore();
    await store.set(playItemAtom, makeItem('album-2', 'Album Two'));
    store.set(isPlayingAtom, false);

    store.set(playTrackAtIndexAtom, 1);
    expect(store.get(currentTrackIndexAtom)).toBe(1);
    expect(store.get(isPlayingAtom)).toBe(true);

    store.set(removeFromPlaylistAtom, 0);
    expect(store.get(currentTrackIndexAtom)).toBe(0);
    expect(store.get(currentTrackAtom)?.trackTitle).toBe('B');

    store.set(clearPlaylistAtom);
    expect(store.get(playlistAtom)).toEqual([]);
    expect(store.get(currentTrackIndexAtom)).toBe(-1);
    expect(store.get(isPlayingAtom)).toBe(false);
  });
});
