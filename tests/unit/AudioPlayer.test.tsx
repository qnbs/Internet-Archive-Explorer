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
});
