import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getDefaultStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ItemDetailModal } from '@/components/ItemDetailModal';
import { clearPlaylistAtom, currentTrackAtom, isPlayingAtom } from '@/store/audioPlayer';
import { libraryItemsAtom } from '@/store/favorites';
import { defaultSettings, settingsAtom } from '@/store/settings';
import type { ArchiveItemSummary, ArchiveMetadata } from '@/types';
import { MediaType } from '@/types';

const addToast = vi.fn();

vi.mock('@/contexts/ToastContext', () => ({
  useToast: () => ({ addToast }),
}));

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
  }),
}));

vi.mock('@/services/archiveService', () => ({
  getItemMetadata: vi.fn(),
  getItemPlainText: vi.fn(),
}));

const { getItemMetadata } = await import('@/services/archiveService');

const sampleItem: ArchiveItemSummary = {
  identifier: 'audio-sample',
  title: 'Sample Audio Item',
  publicdate: '2020-06-01',
  mediatype: MediaType.Audio,
};

const mockMetadata: ArchiveMetadata = {
  metadata: {
    identifier: 'audio-sample',
    title: 'Sample Audio Item',
    publicdate: '2020-06-01',
    mediatype: MediaType.Audio,
    description: 'A short description for tests.',
  },
  files: [
    {
      name: 'sample.mp3',
      source: 'original',
      size: '1024',
      format: 'VBR MP3',
    },
  ],
};

function renderModal(onClose = vi.fn(), item = sampleItem) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const props = {
    item,
    onClose,
    onCreatorSelect: vi.fn(),
    onUploaderSelect: vi.fn(),
    onEmulate: vi.fn(),
  };
  return {
    onClose,
    ...render(
      <QueryClientProvider client={client}>
        <ItemDetailModal {...props} />
      </QueryClientProvider>,
    ),
  };
}

describe('ItemDetailModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getDefaultStore().set(libraryItemsAtom, {});
    vi.mocked(getItemMetadata).mockReset();
    vi.mocked(getItemMetadata).mockResolvedValue(mockMetadata);
  });

  it('renders dialog with item title after metadata loads', async () => {
    renderModal();
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeTruthy();
      expect(screen.getByRole('heading', { name: sampleItem.title })).toBeTruthy();
    });
  });

  it('shows retry when metadata fetch fails', async () => {
    vi.mocked(getItemMetadata).mockRejectedValue(new Error('network down'));
    renderModal();

    expect(await screen.findByText('common:error')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'common:retry' })).toBeTruthy();
  });

  it('adds item to library and toast when favorite is clicked', async () => {
    const user = userEvent.setup();
    renderModal();

    const favoriteBtn = await screen.findByRole('button', {
      name: 'modals:details.save',
    });
    await user.click(favoriteBtn);

    expect(getDefaultStore().get(libraryItemsAtom)[sampleItem.identifier]).toBeTruthy();
    expect(addToast).toHaveBeenCalledWith('favorites:added', 'success');
  });

  it('switches to files tab and lists downloadable file', async () => {
    const user = userEvent.setup();
    renderModal();

    await waitFor(() => expect(screen.getByRole('tablist')).toBeTruthy());
    await user.click(screen.getByRole('tab', { name: /common:files/ }));

    expect(await screen.findByRole('button', { name: /sample\.mp3/ })).toBeTruthy();
    const directLink = screen.getByRole('link', { name: 'downloads:directFile' });
    expect(directLink.getAttribute('href')).toBe(
      'https://archive.org/download/audio-sample/sample.mp3',
    );
  });

  it('calls onClose after Escape via focus trap (close animation delay)', async () => {
    const onClose = vi.fn();
    renderModal(onClose);

    await screen.findByRole('heading', { name: sampleItem.title });
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1), { timeout: 500 });
  });

  describe('playing a recording', () => {
    const store = getDefaultStore();

    beforeEach(() => store.set(clearPlaylistAtom));
    afterEach(() => store.set(settingsAtom, defaultSettings));

    it('has exactly one play button, which pauses the player of the app as well', async () => {
      const user = userEvent.setup();
      renderModal();
      const button = await screen.findByRole('button', { name: 'modals:details.playAudio' });
      await waitFor(() => expect(button).toHaveProperty('disabled', false));
      expect(screen.queryByRole('slider', { name: 'audiothek:player.seek' })).toBeNull();
      await user.click(button);
      expect(store.get(isPlayingAtom)).toBe(true);
      expect(store.get(currentTrackAtom)?.identifier).toBe(sampleItem.identifier);
      expect(document.querySelector('audio')).toBeNull();

      await user.click(screen.getByRole('button', { name: 'common:pause' }));
      expect(store.get(isPlayingAtom)).toBe(false);
      // It stays after a pause, so one can go on from the same place.
      expect(screen.getByRole('slider', { name: 'audiothek:player.seek' })).toBeTruthy();
    });

    it('does not start again by itself after a pause', async () => {
      store.set(settingsAtom, { ...defaultSettings, autoplayMedia: true });
      renderModal();
      await waitFor(() => expect(store.get(isPlayingAtom)).toBe(true));
      act(() => store.set(isPlayingAtom, false));
      await new Promise((resolve) => setTimeout(resolve, 250));
      expect(store.get(isPlayingAtom)).toBe(false);
    });

    it('goes on when the details are closed', async () => {
      const user = userEvent.setup();
      const { unmount } = renderModal();
      const button = await screen.findByRole('button', { name: 'modals:details.playAudio' });
      await waitFor(() => expect(button).toHaveProperty('disabled', false));
      await user.click(button);
      unmount();
      expect(store.get(isPlayingAtom)).toBe(true);
    });
  });

  it('moves between the sections with the arrow keys', async () => {
    const user = userEvent.setup();
    renderModal();
    const about = await screen.findByRole('tab', { name: 'modals:details.about' });
    about.focus();
    await user.keyboard('{ArrowRight}');
    const files = screen.getByRole('tab', { name: 'common:files' });
    expect(document.activeElement).toBe(files);
    expect(files.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel').id).toBe(files.getAttribute('aria-controls'));
  });

  it('copies a link to the find where the system has no share menu', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    renderModal();
    await user.click(await screen.findByRole('button', { name: 'modals:details.share' }));
    expect(writeText.mock.calls[0][0]).toMatch(/\?modal=itemDetail&id=audio-sample$/);
    expect(addToast).toHaveBeenCalledWith('modals:details.linkCopied', 'success');
  });

  it.each([
    ['dosbox', 'modals:details.playGame', true],
    [undefined, 'modals:details.notPlayable', false],
  ])(
    'offers a program with the machine %s only if it starts here',
    async (emulator, text, isButton) => {
      const program = { ...sampleItem, mediatype: MediaType.Software };
      vi.mocked(getItemMetadata).mockResolvedValue({
        ...mockMetadata,
        metadata: { ...mockMetadata.metadata, mediatype: MediaType.Software, emulator },
      });
      renderModal(vi.fn(), program);
      await waitFor(() => {
        const shown = screen.getByText(text).closest('button');
        expect(!!shown && !shown.disabled).toBe(isButton);
      });
    },
  );
});
