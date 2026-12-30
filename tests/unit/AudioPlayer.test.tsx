import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioPlayer } from '@/components/audiothek/AudioPlayer';
import {
  currentTrackIndexAtom,
  isPlayingAtom,
  playerVolumeAtom,
  playlistAtom,
  playTrackAtIndexAtom,
} from '@/store/audioPlayer';
import { progressAtom, removeProgressAtom, saveProgressAtom } from '@/store/progress';
import { MediaType, type PlayableTrack } from '@/types';

const formatMockTranslation = (key: string, params?: Record<string, string | number>): string => {
  if (!params) return key;
  if ('title' in params) return `${key}:${params.title}`;
  if ('current' in params) return `${params.current} / ${params.total}`;
  return key;
};

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    t: formatMockTranslation,
    language: 'en',
  }),
}));

const TRACKS: PlayableTrack[] = [
  {
    identifier: 'audio-one',
    title: 'Very Long Symphony Title With Many Movements And Details',
    trackTitle: 'Movement I',
    creator: 'First Orchestra',
    publicdate: '2020-01-01T00:00:00Z',
    mediatype: MediaType.Audio,
    playableUrl: 'https://archive.org/download/audio-one/01.mp3',
  },
  {
    identifier: 'audio-two',
    title: 'Second Recording',
    trackTitle: 'Movement II',
    creator: 'Second Ensemble',
    publicdate: '2020-01-02T00:00:00Z',
    mediatype: MediaType.Audio,
    playableUrl: 'https://archive.org/download/audio-two/02.mp3',
  },
];

describe('AudioPlayer and PlaylistPanel', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('exposes accessible labels on controls and timeline slider without hiding the timeline on mobile', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);

    const store = createStore();
    store.set(playlistAtom, TRACKS);
    store.set(currentTrackIndexAtom, 0);
    store.set(isPlayingAtom, false);

    render(
      <Provider store={store}>
        <AudioPlayer />
      </Provider>,
    );

    expect(screen.getByRole('region', { name: 'audiothek:player.nowPlaying' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'audiothek:player.previous' }).getAttribute('type'),
    ).toBe('button');
    expect(screen.getByRole('button', { name: 'audiothek:player.play' }).getAttribute('type')).toBe(
      'button',
    );
    expect(screen.getByRole('button', { name: 'audiothek:player.next' }).getAttribute('type')).toBe(
      'button',
    );
    const playlistButton = screen.getByRole('button', { name: 'audiothek:player.playlist' });
    expect(playlistButton.getAttribute('type')).toBe('button');

    const slider = screen.getByRole('slider', { name: 'audiothek:player.seek' });
    expect(slider.closest('.hidden')).toBeNull();
    expect(slider.className).toContain('min-h-11');
    expect(slider.className).toContain('accent-board');
    expect(Number(slider.getAttribute('aria-valuenow'))).toBeLessThanOrEqual(
      Number(slider.getAttribute('aria-valuemax')),
    );
  });

  it('ignores AbortError during rapid track switches and keeps playing the newly selected track', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);

    let rejectFirstPlay!: (reason?: unknown) => void;
    const playSpy = vi
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockImplementationOnce(
        () =>
          new Promise<void>((_resolve, reject) => {
            rejectFirstPlay = reject;
          }),
      )
      .mockResolvedValue(undefined);

    const store = createStore();
    store.set(playlistAtom, TRACKS);
    store.set(currentTrackIndexAtom, 0);
    store.set(isPlayingAtom, true);

    render(
      <Provider store={store}>
        <AudioPlayer />
      </Provider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'audiothek:player.next' }));
    rejectFirstPlay(new DOMException('The play() request was interrupted.', 'AbortError'));

    await waitFor(() => {
      expect(playSpy).toHaveBeenCalledTimes(2);
    });
    expect(store.get(currentTrackIndexAtom)).toBe(1);
    expect(store.get(isPlayingAtom)).toBe(true);
  });

  it('opens a dialog playlist with always-visible touch buttons that start playback on selection', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);

    const store = createStore();
    store.set(playlistAtom, TRACKS);
    store.set(currentTrackIndexAtom, 0);
    store.set(isPlayingAtom, false);

    render(
      <Provider store={store}>
        <AudioPlayer />
      </Provider>,
    );

    // On a busy computer the first load alone can outlast the patience of the search below.
    await import('@/components/audiothek/PlaylistPanel');
    fireEvent.click(screen.getByRole('button', { name: 'audiothek:player.playlist' }));
    const dialog = await screen.findByRole('dialog', { name: 'audiothek:player.playlist' });
    expect(dialog).toBeTruthy();

    const playSecond = screen.getByRole('button', {
      name: 'audiothek:player.playTrack:Movement II',
    });
    expect(playSecond.closest('.opacity-0')).toBeNull();

    fireEvent.click(playSecond);
    expect(store.get(currentTrackIndexAtom)).toBe(1);
    expect(store.get(isPlayingAtom)).toBe(true);
  });

  it('moves within the recording and keeps the volume for the next visit', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
    const store = createStore();
    store.set(playlistAtom, TRACKS);
    store.set(currentTrackIndexAtom, 0);
    const { container, unmount } = render(
      <Provider store={store}>
        <AudioPlayer />
      </Provider>,
    );
    const audio = container.querySelector('audio') as HTMLAudioElement;
    Object.defineProperty(audio, 'duration', { value: 90 });
    fireEvent(audio, new Event('durationchange'));

    fireEvent.change(screen.getByRole('slider', { name: 'audiothek:player.seek' }), {
      target: { value: '30' },
    });
    expect(audio.currentTime).toBe(30);
    fireEvent.change(screen.getByLabelText('audiothek:player.volume'), {
      target: { value: '0.25' },
    });
    expect(audio.volume).toBe(0.25);
    unmount();

    const nextVisit = createStore();
    nextVisit.set(playlistAtom, TRACKS);
    nextVisit.set(currentTrackIndexAtom, 0);
    const { container: next } = render(
      <Provider store={nextVisit}>
        <AudioPlayer />
      </Provider>,
    );
    expect(next.querySelector('audio')?.volume).toBe(0.25);
  });

  it('also follows a recording that was only queued before', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    const store = createStore();
    store.set(playlistAtom, TRACKS);
    store.set(currentTrackIndexAtom, -1);
    store.set(playerVolumeAtom, 0.5);
    const { container } = render(
      <Provider store={store}>
        <AudioPlayer />
      </Provider>,
    );
    expect(container.querySelector('audio')).toBeNull();

    act(() => store.set(playTrackAtIndexAtom, 0));
    const audio = container.querySelector('audio') as HTMLAudioElement;
    Object.defineProperty(audio, 'duration', { value: 90 });
    fireEvent(audio, new Event('durationchange'));
    const timeline = screen.getByRole('slider', { name: 'audiothek:player.seek' });
    expect(timeline.getAttribute('aria-valuemax')).toBe('90');
    fireEvent.change(timeline, { target: { value: '30' } });
    expect(audio.currentTime).toBe(30);
    expect(audio.volume).toBe(0.5);
  });

  describe('the place in a recording', () => {
    const [first, second] = TRACKS.map((track, index) => ({
      ...track,
      fileName: `0${index + 1}.mp3`,
    }));
    const place = { identifier: 'audio-one', file: '01.mp3', position: 605, length: 1800 };

    const openPlayer = (hasPlace: boolean) => {
      vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => undefined);
      vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
      vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
      const store = createStore();
      if (hasPlace) store.set(saveProgressAtom, { ...place, isFinished: false });
      store.set(playlistAtom, [first, second]);
      store.set(currentTrackIndexAtom, 0);
      const { container } = render(
        <Provider store={store}>
          <AudioPlayer />
        </Provider>,
      );
      const audio = container.querySelector('audio') as HTMLAudioElement;
      Object.defineProperty(audio, 'duration', { value: 1800, configurable: true });
      const start = () => {
        Object.defineProperty(audio, 'paused', { value: false, configurable: true });
        fireEvent.loadedMetadata(audio);
        fireEvent.play(audio);
      };
      const runTo = (seconds: number) => {
        audio.currentTime = seconds;
        fireEvent.timeUpdate(audio);
      };
      return { store, audio, start, runTo };
    };

    it('shows where it goes on, and goes there with the start', () => {
      const { audio, start } = openPlayer(true);
      const slider = screen.getByRole<HTMLInputElement>('slider', {
        name: 'audiothek:player.seek',
      });
      expect([slider.value, slider.max]).toEqual(['600', '1800']);
      // Nobody has asked for it yet, so nothing is loaded from there.
      fireEvent.loadedMetadata(audio);
      expect(audio.currentTime).toBe(0);
      start();
      expect(audio.currentTime).toBe(600);
    });

    it('stores the place now and then, when the page is left, and before the next track', () => {
      vi.useFakeTimers({ now: 100_000 });
      const { store, start, runTo } = openPlayer(false);
      const position = () => store.get(progressAtom)[0]?.position;
      start();
      runTo(20);
      expect(position()).toBe(20);
      runTo(21);
      expect(position()).toBe(20);
      fireEvent(window, new Event('pagehide'));
      expect(position()).toBe(21);
      vi.advanceTimersByTime(5000);
      runTo(26);
      expect(position()).toBe(26);
      runTo(28);
      act(() => store.set(playTrackAtIndexAtom, 1));
      expect(store.get(progressAtom)).toMatchObject([
        { identifier: 'audio-one', file: '01.mp3', position: 28, length: 1800, isFinished: false },
      ]);
      vi.useRealTimers();
    });

    it('goes to the beginning with "next" if there is only one recording', () => {
      const { store, audio, start, runTo } = openPlayer(false);
      act(() => store.set(playlistAtom, [first]));
      start();
      runTo(100);
      fireEvent.click(screen.getByRole('button', { name: 'audiothek:player.next' }));
      expect(audio.currentTime).toBe(0);
    });

    it('does not bring back a place that was removed while it plays', () => {
      const { store, audio, start, runTo } = openPlayer(false);
      start();
      runTo(100);
      act(() => store.set(removeProgressAtom, 'audio-one'));
      runTo(110);
      fireEvent.pause(audio);
      expect(store.get(progressAtom)).toEqual([]);
      // Whoever starts it again wants to go on with it later.
      start();
      runTo(120);
      fireEvent.pause(audio);
      expect(store.get(progressAtom)).toMatchObject([{ file: '01.mp3', position: 120 }]);
    });

    it('notices when a call or the headset stops it, and when that goes on', () => {
      const { store, audio, start, runTo } = openPlayer(false);
      act(() => store.set(isPlayingAtom, true));
      start();
      runTo(100);
      const tell = (paused: boolean) => {
        Object.defineProperty(audio, 'paused', { value: paused, configurable: true });
        fireEvent(audio, new Event(paused ? 'pause' : 'play'));
      };
      tell(true);
      expect(store.get(isPlayingAtom)).toBe(false);
      expect(screen.getByRole('button', { name: 'audiothek:player.play' })).toBeTruthy();
      tell(false);
      expect(store.get(isPlayingAtom)).toBe(true);

      // A message that comes late, after somebody has pressed play again.
      fireEvent.pause(audio);
      expect(store.get(isPlayingAtom)).toBe(true);
    });

    it('starts from the beginning again after the end', () => {
      const { store, audio, start, runTo } = openPlayer(true);
      start();
      runTo(1799);
      fireEvent.ended(audio);
      expect(store.get(progressAtom)).toMatchObject([{ file: '01.mp3', isFinished: true }]);
    });
  });
});
