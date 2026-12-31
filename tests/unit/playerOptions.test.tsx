import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioPlayer } from '@/components/audiothek/AudioPlayer';
import {
  awaitVoiceAtom,
  currentTrackIndexAtom,
  isPlayingAtom,
  isReadingAtom,
  playerVolumeAtom,
  playlistAtom,
  playTrackAtIndexAtom,
  sleepAtom,
  startReaderAtom,
} from '@/store/audioPlayer';
import { speedAtom } from '@/store/playerSpeed';
import { MediaType, type PlayableTrack } from '@/types';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      [key.split('.').pop(), ...Object.values(values ?? {})].join(' '),
    language: 'en',
  }),
}));

const track = (identifier: string, collection: string): PlayableTrack => ({
  identifier,
  title: identifier,
  collection: [collection],
  fileName: `${identifier}.mp3`,
  publicdate: '2020-01-01T00:00:00Z',
  mediatype: MediaType.Audio,
  playableUrl: `https://archive.org/download/${identifier}/${identifier}.mp3`,
});
const TRACKS = [
  track('book', 'librivoxaudio'),
  track('song', 'etree'),
  track('radio', 'oldtimeradio'),
];

const openPlayer = async () => {
  const store = createStore();
  store.set(playlistAtom, TRACKS);
  store.set(currentTrackIndexAtom, 0);
  store.set(isPlayingAtom, true);
  const { container } = render(
    <Provider store={store}>
      <AudioPlayer />
    </Provider>,
  );
  const audio = container.querySelector('audio') as HTMLAudioElement;
  // The part for speed and timer has a file of its own.
  await vi.waitFor(() => expect(audio.preservesPitch).toBe(true), { timeout: 5000 });
  return { store, audio };
};
const openOptions = async () => {
  fireEvent.click(await screen.findByRole('button', { name: /^options/ }, { timeout: 5000 }));
  return within(await screen.findByRole('dialog', { name: 'options' }, { timeout: 5000 }));
};

describe('speed and sleep timer', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('keeps the speed for everything spoken, and leaves music alone', async () => {
    const { store, audio } = await openPlayer();
    const panel = await openOptions();
    fireEvent.click(panel.getByRole('radio', { name: '1.5×' }));
    expect([audio.playbackRate, audio.defaultPlaybackRate]).toEqual([1.5, 1.5]);
    expect(screen.getByRole('button', { name: 'options: 1.5×' })).toBeTruthy();

    act(() => store.set(playTrackAtIndexAtom, 1));
    expect(audio.playbackRate).toBe(1);
    // Somebody may want to hear a solo slowly, but only this one.
    act(() => store.set(speedAtom, 0.75));
    expect(audio.playbackRate).toBe(0.75);

    act(() => store.set(playTrackAtIndexAtom, 2));
    expect(audio.playbackRate).toBe(1.5);
    expect(localStorage.getItem('audio-speed')).toBe('1.5');
  });

  it('does not trust a stored speed that it does not offer', async () => {
    localStorage.setItem('audio-speed', '16');
    const { audio } = await openPlayer();
    expect(audio.playbackRate).toBe(1);
  });

  it('fades out, stops, and is as loud as before the next time', async () => {
    const { store, audio } = await openPlayer();
    const panel = await openOptions();
    act(() => store.set(playerVolumeAtom, 0.8));
    vi.useFakeTimers({ now: 1_000_000, toFake: ['Date'] });
    fireEvent.click(panel.getByRole('radio', { name: 'sleepMinutes 15' }));
    expect(screen.getByRole('button', { name: 'options: 1×, sleepIsOn' })).toBeTruthy();
    expect(panel.getByRole('status').textContent).toMatch(/^sleepAt /);

    vi.setSystemTime(1_000_000 + 14 * 60_000);
    fireEvent.timeUpdate(audio);
    expect(audio.volume).toBe(0.8);
    vi.setSystemTime(1_000_000 + 15 * 60_000 - 5000);
    fireEvent.timeUpdate(audio);
    expect(audio.volume).toBeCloseTo(0.4);

    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    pause.mockClear();
    vi.setSystemTime(1_000_000 + 15 * 60_000);
    fireEvent.timeUpdate(audio);
    expect(pause).toHaveBeenCalled();
    fireEvent.pause(audio);
    expect(store.get(isPlayingAtom)).toBe(false);
    expect(store.get(sleepAtom)).toBeNull();
    expect(audio.volume).toBe(0.8);
  });

  it('is loud again at once if somebody turns it off while it fades', async () => {
    const { store, audio } = await openPlayer();
    act(() => store.set(sleepAtom, { minutes: 15, endsAt: Date.now() + 1000 }));
    fireEvent.timeUpdate(audio);
    expect(audio.volume).toBeLessThan(0.2);
    act(() => store.set(sleepAtom, null));
    expect(audio.volume).toBe(1);
  });

  it('does not stop somebody who comes back after its time', async () => {
    const { store, audio } = await openPlayer();
    act(() => store.set(isPlayingAtom, false));
    act(() => store.set(sleepAtom, { minutes: 15, endsAt: Date.now() - 1000 }));
    act(() => store.set(isPlayingAtom, true));
    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    pause.mockClear();
    fireEvent.play(audio);
    expect(store.get(sleepAtom)).toBeNull();
    fireEvent.timeUpdate(audio);
    expect(pause).not.toHaveBeenCalled();
  });

  it('is left to reading aloud while the player is paused', async () => {
    const { store, audio } = await openPlayer();
    act(() => store.set(isPlayingAtom, false));
    act(() => store.set(awaitVoiceAtom, 'text'));
    act(() => store.set(startReaderAtom, 'text'));
    expect(store.get(isReadingAtom)).toBe(true);
    const sleep = { minutes: 15, endsAt: Date.now() - 1000 };
    act(() => store.set(sleepAtom, sleep));
    // Browsers also report this if somebody moves the place of a paused recording.
    fireEvent.timeUpdate(audio);
    // The clock for a pause would end it in the next moment.
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(store.get(sleepAtom)).toEqual(sleep);
  });

  it('is off once its time has passed in a pause', async () => {
    const { store } = await openPlayer();
    act(() => store.set(isPlayingAtom, false));
    act(() => store.set(sleepAtom, { minutes: 15, endsAt: Date.now() + 50 }));
    await waitFor(() => expect(store.get(sleepAtom)).toBeNull());
  });

  it('also stops if its time comes while the next part is loading', async () => {
    const { store, audio } = await openPlayer();
    // A pause before the timer was set says nothing about it.
    act(() => store.set(isPlayingAtom, false));
    act(() => store.set(isPlayingAtom, true));
    act(() => store.set(sleepAtom, { minutes: 15, endsAt: Date.now() + 50 }));
    await new Promise((resolve) => setTimeout(resolve, 60));
    fireEvent.ended(audio);
    expect(store.get(currentTrackIndexAtom)).toBe(1);
    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    pause.mockClear();
    fireEvent.play(audio);
    expect(pause).toHaveBeenCalled();
    expect(store.get(sleepAtom)).toBeNull();
  });

  it('keeps the focus in the panel, where Tab only stops at the chosen speed and time', async () => {
    await openPlayer();
    const panel = await openOptions();
    panel.getByRole('radio', { name: 'sleepOff' }).focus();
    fireEvent.keyDown(window, { key: 'Tab' });
    const close = panel.getByRole('button', { name: 'closeOptions' });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(panel.getByRole('radio', { name: 'sleepOff' }));
  });

  it('stops at the end of the part, only once', async () => {
    const { store, audio } = await openPlayer();
    const panel = await openOptions();
    fireEvent.click(panel.getByRole('radio', { name: 'sleepEndOfPart' }));
    fireEvent.ended(audio);
    expect(store.get(isPlayingAtom)).toBe(false);
    expect(store.get(currentTrackIndexAtom)).toBe(0);
    act(() => store.set(isPlayingAtom, true));
    fireEvent.ended(audio);
    expect(store.get(currentTrackIndexAtom)).toBe(1);
  });
});
