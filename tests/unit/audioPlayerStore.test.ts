import { createStore } from 'jotai';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getItemMetadata } from '@/services/archiveService';
import {
  addToQueueAtom,
  advanceOnTrackEndAtom,
  clearPlaylistAtom,
  currentTrackAtom,
  currentTrackIndexAtom,
  isPlayingAtom,
  isSkippedAtom,
  nextTrackAtom,
  pausePlayerAtom,
  playerElementAtom,
  playItemAtom,
  playlistAtom,
  playTrackAtIndexAtom,
  removeFromPlaylistAtom,
  togglePlayPauseAtom,
} from '@/store/audioPlayer';
import { saveProgressAtom } from '@/store/progress';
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

  it('does not resurrect a cleared playlist when an in-flight addToQueueAtom resolves later', async () => {
    let resolveQueued!: (meta: ArchiveMetadata) => void;
    vi.mocked(getItemMetadata).mockReturnValue(
      new Promise((resolve) => {
        resolveQueued = resolve;
      }),
    );

    const store = createStore();
    const pendingQueue = store.set(addToQueueAtom, makeItem('late-item', 'Late Item'));
    store.set(clearPlaylistAtom);

    resolveQueued(
      makeMetadata('late-item', [{ name: '01.mp3', source: 'derivative', format: 'VBR MP3' }]),
    );
    await pendingQueue;

    expect(store.get(playlistAtom)).toEqual([]);
    expect(store.get(currentTrackIndexAtom)).toBe(-1);
  });

  it('allows re-queuing the same item after clearPlaylistAtom while an earlier fetch is still pending', async () => {
    let resolveFirst!: (meta: ArchiveMetadata) => void;
    let resolveSecond!: (meta: ArchiveMetadata) => void;
    let calls = 0;
    vi.mocked(getItemMetadata).mockImplementation(() => {
      calls += 1;
      return new Promise((resolve) => {
        if (calls === 1) resolveFirst = resolve;
        else resolveSecond = resolve;
      });
    });

    const store = createStore();
    const item = makeItem('requeue-album', 'Requeue Album');
    const staleQueue = store.set(addToQueueAtom, item);
    store.set(clearPlaylistAtom);
    const freshQueue = store.set(addToQueueAtom, item);

    resolveFirst(
      makeMetadata('requeue-album', [
        { name: '01-old.mp3', source: 'derivative', format: 'VBR MP3', title: 'Old' },
      ]),
    );
    await staleQueue;
    expect(store.get(playlistAtom)).toEqual([]);

    resolveSecond(
      makeMetadata('requeue-album', [
        { name: '01-new.mp3', source: 'derivative', format: 'VBR MP3', title: 'New' },
      ]),
    );
    await freshQueue;
    expect(store.get(playlistAtom).map((track) => track.trackTitle)).toEqual(['New']);
  });

  it('preserves pending playItemAtom requests when a track auto-advances and stops at album end', async () => {
    let resolveNextAlbum!: (meta: ArchiveMetadata) => void;
    vi.mocked(getItemMetadata).mockImplementation((id) => {
      if (id === 'new-album') {
        return new Promise((resolve) => {
          resolveNextAlbum = resolve;
        });
      }
      return Promise.resolve(
        makeMetadata('current-album', [
          { name: '01.mp3', source: 'derivative', format: 'VBR MP3', track: '1', title: 'One' },
          { name: '02.mp3', source: 'derivative', format: 'VBR MP3', track: '2', title: 'Two' },
        ]),
      );
    });

    const store = createStore();
    await store.set(playItemAtom, makeItem('current-album', 'Current Album'));

    const pendingPlay = store.set(playItemAtom, makeItem('new-album', 'New Album'));
    store.set(advanceOnTrackEndAtom);
    expect(store.get(currentTrackIndexAtom)).toBe(1);
    expect(store.get(isPlayingAtom)).toBe(true);

    // Reaching the end of the album pauses playback cleanly instead of looping forever.
    store.set(advanceOnTrackEndAtom);
    expect(store.get(isPlayingAtom)).toBe(false);

    resolveNextAlbum(
      makeMetadata('new-album', [
        { name: '01.mp3', source: 'derivative', format: 'VBR MP3', track: '1', title: 'Fresh' },
      ]),
    );
    await pendingPlay;

    expect(store.get(currentTrackAtom)?.identifier).toBe('new-album');
    expect(store.get(isPlayingAtom)).toBe(true);
  });

  it('goes on with the track that was playing, and not from the first one', async () => {
    const files = ['1.mp3', '2.mp3'].map((name) => ({
      name,
      source: 'original',
      format: 'VBR MP3',
    }));
    const store = createStore();
    // Known files start it at once, within the click.
    void store.set(playItemAtom, makeItem('album'), files);
    expect(store.get(isPlayingAtom)).toBe(true);
    expect(getItemMetadata).not.toHaveBeenCalled();

    store.set(playTrackAtIndexAtom, 1);
    store.set(pausePlayerAtom);
    await store.set(playItemAtom, makeItem('album'), files);
    expect(store.get(currentTrackIndexAtom)).toBe(1);
    expect(store.get(isPlayingAtom)).toBe(true);
  });

  describe('with places from earlier', () => {
    const files = ['1.mp3', '2.mp3', '3.mp3'].map((name) => ({
      name,
      source: 'original',
      format: 'VBR MP3',
    }));
    const place = { identifier: 'book', file: '2.mp3', position: 300, length: 1800 };
    const open = (isFinished: boolean) => {
      const store = createStore();
      store.set(saveProgressAtom, { ...place, position: isFinished ? 1800 : 300, isFinished });
      return store;
    };

    it('opens a book with the chapter that was on, or with the one after it', () => {
      const begun = open(false);
      void begun.set(playItemAtom, makeItem('book'), files);
      expect(begun.get(currentTrackIndexAtom)).toBe(1);
      const finished = open(true);
      void finished.set(playItemAtom, makeItem('book'), files);
      expect(finished.get(currentTrackIndexAtom)).toBe(2);
    });

    it.each([
      [
        'the details',
        (store: ReturnType<typeof createStore>) =>
          void store.set(playItemAtom, makeItem('book'), files),
      ],
      ['the player', (store: ReturnType<typeof createStore>) => store.set(togglePlayPauseAtom)],
    ])('does not repeat a finished chapter after a reload, from %s', (_name, press) => {
      const store = open(false);
      void store.set(playItemAtom, makeItem('book'), files);
      store.set(pausePlayerAtom);
      store.set(saveProgressAtom, { ...place, position: 1780, isFinished: true });
      // Paused shortly before the end, it goes on there as long as the app is open.
      store.set(playerElementAtom, { currentTime: 1780, ended: false } as HTMLAudioElement);
      press(store);
      expect(store.get(currentTrackIndexAtom)).toBe(1);

      store.set(pausePlayerAtom);
      store.set(playerElementAtom, { currentTime: 0, ended: false } as HTMLAudioElement);
      press(store);
      expect(store.get(currentTrackIndexAtom)).toBe(2);
      expect(store.get(isPlayingAtom)).toBe(true);
    });

    it('takes a track that somebody chose as wanted, and the next one not', () => {
      const store = open(false);
      void store.set(playItemAtom, makeItem('book'), files);
      store.set(nextTrackAtom);
      expect(store.get(isSkippedAtom)).toBe(true);
      store.set(playTrackAtIndexAtom, 1);
      expect(store.get(isSkippedAtom)).toBe(false);
    });
  });

  it('does not start a slow recording after something else has begun', async () => {
    let resolveSlow!: (meta: ArchiveMetadata) => void;
    vi.mocked(getItemMetadata).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSlow = resolve;
        }),
    );
    const slowFiles = makeMetadata('slow', [
      { name: 's.mp3', source: 'original', format: 'VBR MP3' },
    ]);
    const store = createStore();
    const slowPlay = store.set(playItemAtom, makeItem('slow'));
    // A film or a game.
    store.set(pausePlayerAtom);
    resolveSlow(slowFiles);
    await slowPlay;
    expect(store.get(isPlayingAtom)).toBe(false);
    expect(store.get(playlistAtom)).toEqual([]);

    const slowAgain = store.set(playItemAtom, makeItem('slow'));
    // Another recording, with files that are known already.
    void store.set(playItemAtom, makeItem('other'), [
      { name: 'o.mp3', source: 'original', format: 'VBR MP3' },
    ]);
    resolveSlow(slowFiles);
    await slowAgain;
    expect(store.get(currentTrackAtom)?.identifier).toBe('other');
    expect(store.get(playlistAtom)).toHaveLength(1);
    expect(store.get(isPlayingAtom)).toBe(true);
  });
});
