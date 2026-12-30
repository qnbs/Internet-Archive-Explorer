import { render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { expect, it, vi } from 'vitest';
import { AudioPlayer } from '@/components/audiothek/AudioPlayer';
import { currentTrackIndexAtom, playlistAtom } from '@/store/audioPlayer';
import { MediaType } from '@/types';
import { logger } from '@/utils/logger';

vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ t: (key: string) => key }) }));
vi.mock('@/components/audiothek/PlayerSession', () => {
  throw new Error('gone');
});

it('offers no speed that would not count, and plays on, if the file for it is missing', async () => {
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => undefined);
  const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
  const store = createStore();
  store.set(playlistAtom, [
    {
      identifier: 'one',
      title: 'One',
      publicdate: '',
      mediatype: MediaType.Audio,
      playableUrl: 'https://archive.org/download/one/1.mp3',
    },
  ]);
  store.set(currentTrackIndexAtom, 0);
  render(
    <Provider store={store}>
      <AudioPlayer />
    </Provider>,
  );
  await vi.waitFor(() => expect(warn).toHaveBeenCalled(), 5000);
  expect(screen.getByRole('button', { name: 'audiothek:player.play' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: /player\.options/ })).toBeNull();
});
