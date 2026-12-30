import { fireEvent, render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { expect, it, vi } from 'vitest';
import { AudioPlayer } from '@/components/audiothek/AudioPlayer';
import { currentTrackIndexAtom, playlistAtom } from '@/store/audioPlayer';
import { toastAtom } from '@/store/toast';
import { MediaType } from '@/types';
import { reloadPage } from '@/utils/leavePage';

vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ t: (key: string) => key }) }));
vi.mock('@/utils/leavePage', () => ({ reloadPage: vi.fn() }));
vi.mock('@/components/audiothek/PlaylistPanel', () => {
  throw new Error('gone');
});

it('says that the playlist is missing, and never loads the page again while something plays', async () => {
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => undefined);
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
  fireEvent.click(screen.getByRole('button', { name: /playlist/i }));
  await vi.waitFor(() => expect(store.get(toastAtom)?.type).toBe('error'), 5000);
  expect(reloadPage).not.toHaveBeenCalled();
});
