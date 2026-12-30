import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type SessionButtons, useMediaSession } from '@/hooks/useMediaSession';

const handlers = new Map<string, MediaSessionActionHandler | null>();
const session = {
  metadata: null as MediaMetadataInit | null,
  playbackState: 'none',
  setActionHandler: vi.fn((action: string, handler: MediaSessionActionHandler | null) => {
    // Like a browser that does not know this button.
    if (action === 'seekto') throw new TypeError('unknown');
    handlers.set(action, handler);
  }),
  setPositionState: vi.fn(),
};
const press = (action: MediaSessionAction, seekOffset?: number) =>
  handlers.get(action)?.({ action, seekOffset });

const Player: React.FC<{ name: string; buttons?: Partial<SessionButtons> }> = ({
  name,
  buttons,
}) => {
  const [media, setMedia] = useState<HTMLAudioElement | null>(null);
  useMediaSession(
    media,
    { identifier: name, title: `Title ${name}`, creator: ['Ann', 'Bob'], album: 'Album' },
    { play: vi.fn(), pause: vi.fn(), ...buttons },
  );
  return <audio ref={setMedia} data-testid={name} />;
};
const start = (name: string, duration = 100) => {
  const media = screen.getByTestId<HTMLAudioElement>(name);
  Object.defineProperty(media, 'duration', { value: duration, configurable: true });
  Object.defineProperty(media, 'paused', { value: false, configurable: true });
  fireEvent.play(media);
  return media;
};

const covers: HTMLImageElement[] = [];
/** jsdom loads no pictures. */
const showCover = (width: number, height: number, cover = covers[covers.length - 1]) => {
  Object.defineProperty(cover, 'naturalWidth', { value: width, configurable: true });
  Object.defineProperty(cover, 'naturalHeight', { value: height, configurable: true });
  fireEvent.load(cover);
};

describe('useMediaSession', () => {
  beforeEach(() => {
    handlers.clear();
    covers.length = 0;
    vi.stubGlobal('Image', function FakeImage() {
      const cover = document.createElement('img');
      covers.push(cover);
      return cover;
    });
    vi.stubGlobal(
      'MediaMetadata',
      class {
        constructor(init: MediaMetadataInit) {
          Object.assign(this, init);
        }
      },
    );
    Object.defineProperty(navigator, 'mediaSession', { value: session, configurable: true });
    session.metadata = null;
    session.setPositionState.mockReset();
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, 'mediaSession');
  });

  it('shows nothing before the start, and then title, creator and cover', () => {
    render(<Player name="one" />);
    expect(session.metadata).toBeNull();
    start('one');
    expect(session.metadata).toMatchObject({
      title: 'Title one',
      artist: 'Ann, Bob',
      album: 'Album',
    });
    showCover(180, 120);
    expect(session.metadata?.artwork).toEqual([
      { src: 'https://archive.org/cors/one/__ia_thumb.jpg', sizes: '180x120' },
    ]);
    expect(session.playbackState).toBe('playing');
  });

  it('tries the other address of the cover if the first one fails', () => {
    render(<Player name="one" />);
    start('one');
    fireEvent.error(covers[covers.length - 1]);
    showCover(180, 120);
    const [cover] = session.metadata?.artwork ?? [];
    expect(cover?.src).toBe('https://archive.org/download/one/__ia_thumb.jpg');
    // This address may be shown, but not read.
    expect(covers[covers.length - 1]?.hasAttribute('crossorigin')).toBe(false);
  });

  it('has no cover if the archive only sends its temple, or a late one of another find', () => {
    render([<Player key="a" name="a" />, <Player key="b" name="b" />]);
    start('a');
    showCover(320, 220);
    expect(session.metadata?.artwork).toBeUndefined();
    const late = covers[covers.length - 1];
    start('b');
    showCover(180, 180, late);
    expect(session.metadata?.artwork).toBeUndefined();
  });

  it('goes back 15 seconds and on 30, or as far as the device asks, within the file', () => {
    render(<Player name="one" />);
    const media = start('one');
    media.currentTime = 40;
    press('seekbackward');
    expect(media.currentTime).toBe(25);
    press('seekforward');
    expect(media.currentTime).toBe(55);
    press('seekforward', 10);
    expect(media.currentTime).toBe(65);
    press('seekforward', 90);
    expect(media.currentTime).toBe(100);
    press('seekbackward', 500);
    expect(media.currentTime).toBe(0);
  });

  it('has buttons for the parts only if there are some, and uses the latest ones', () => {
    const next = vi.fn();
    const { rerender } = render(<Player name="one" />);
    start('one');
    expect(handlers.get('nexttrack')).toBeNull();
    rerender(<Player name="one" buttons={{ next: vi.fn() }} />);
    rerender(<Player name="one" buttons={{ next }} />);
    press('nexttrack');
    expect(next).toHaveBeenCalledTimes(1);
    expect(handlers.get('previoustrack')).toBeNull();
  });

  it('tells the place, but none for something without an end', () => {
    render(<Player name="one" />);
    const media = start('one');
    media.currentTime = 20;
    fireEvent.seeked(media);
    expect(session.setPositionState).toHaveBeenLastCalledWith({
      duration: 100,
      playbackRate: 1,
      position: 20,
    });
    Object.defineProperty(media, 'duration', { value: Number.POSITIVE_INFINITY });
    fireEvent.durationChange(media);
    expect(session.setPositionState).toHaveBeenLastCalledWith(undefined);
  });

  it('belongs to what started last, and is empty when that is gone', () => {
    const { rerender } = render([<Player key="a" name="a" />, <Player key="b" name="b" />]);
    const first = start('a');
    start('b');
    expect(session.metadata?.title).toBe('Title b');
    session.setPositionState.mockClear();
    fireEvent.seeked(first);
    expect(session.setPositionState).not.toHaveBeenCalled();
    // The first one gets another button, but it did not start again.
    rerender([
      <Player key="a" name="a" buttons={{ next: vi.fn() }} />,
      <Player key="b" name="b" />,
    ]);
    expect(session.metadata?.title).toBe('Title b');
    rerender([<Player key="b" name="b" />]);
    expect(session.metadata?.title).toBe('Title b');
    rerender([]);
    expect(session.metadata).toBeNull();
    expect(handlers.get('play')).toBeNull();
  });

  it('does without it in a browser that has none', () => {
    Reflect.deleteProperty(navigator, 'mediaSession');
    render(<Player name="one" />);
    expect(() => start('one')).not.toThrow();
  });
});
