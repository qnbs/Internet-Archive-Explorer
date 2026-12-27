import { act, render, screen, waitFor } from '@testing-library/react';
import { getDefaultStore, useAtomValue, useSetAtom } from 'jotai';
import { MemoryRouter, useSearchParams } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useModalUrlSync } from '@/hooks/useModalUrlSync';
import { useNavigation } from '@/hooks/useNavigation';
import { useUrlSync } from '@/hooks/useUrlSync';
import { activeViewAtom, type ModalState, modalAtom, selectedProfileAtom } from '@/store/app';
import { type ArchiveMetadata, MediaType } from '@/types';

vi.mock('@/services/archiveService', () => ({
  getItemMetadata: vi.fn(),
}));

const { getItemMetadata } = await import('@/services/archiveService');

function TestComponent() {
  useModalUrlSync();
  const modal = useAtomValue(modalAtom);
  const [searchParams] = useSearchParams();

  return (
    <div>
      <div data-testid="modal">{JSON.stringify(modal)}</div>
      <div data-testid="params">{searchParams.toString()}</div>
    </div>
  );
}

function renderWithRouter(initialEntries?: string[], reactStrictMode = false) {
  const testId = initialEntries?.[0] ?? 'default';
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <TestComponent key={testId} />
    </MemoryRouter>,
    { reactStrictMode },
  );
}

const mockMetadata: ArchiveMetadata = {
  metadata: {
    identifier: 'foo-id',
    title: 'Foo Item',
    publicdate: '2020-01-01',
    mediatype: MediaType.Texts,
  },
  files: [],
};

describe('useModalUrlSync', () => {
  beforeEach(() => {
    getDefaultStore().set(modalAtom, { type: 'none' });
    vi.mocked(getItemMetadata).mockReset();
  });

  it('restores a simple modal from ?modal=commandPalette', () => {
    renderWithRouter(['/?modal=commandPalette']);
    expect(screen.getByTestId('modal').textContent).toBe(
      JSON.stringify({ type: 'commandPalette' } as ModalState),
    );
  });

  it('restores an item modal by fetching metadata', async () => {
    vi.mocked(getItemMetadata).mockResolvedValue(mockMetadata);

    renderWithRouter(['/?modal=itemDetail&id=foo-id']);

    await waitFor(() => {
      const modalText = screen.getByTestId('modal').textContent ?? '';
      expect(modalText).toContain('itemDetail');
      expect(modalText).toContain('foo-id');
    });
  });

  it('keeps restored simple modal parameters through Strict Mode initialization', async () => {
    renderWithRouter(['/?view=settings&modal=commandPalette'], true);

    await waitFor(() => {
      expect(screen.getByTestId('modal').textContent).toContain('commandPalette');
      expect(screen.getByTestId('params').textContent).toBe('view=settings&modal=commandPalette');
    });
  });

  it('restores item metadata after Strict Mode cancels the first effect', async () => {
    vi.mocked(getItemMetadata).mockImplementation(async (_id, options) => {
      await Promise.resolve();
      options?.signal?.throwIfAborted();
      return mockMetadata;
    });
    renderWithRouter(['/?view=settings&modal=itemDetail&id=foo-id'], true);

    await waitFor(() => {
      expect(screen.getByTestId('modal').textContent).toContain('foo-id');
      expect(screen.getByTestId('params').textContent).toBe(
        'view=settings&modal=itemDetail&id=foo-id',
      );
    });
  });

  it('clears invalid item modal params when metadata fetch fails', async () => {
    vi.mocked(getItemMetadata).mockRejectedValue(new Error('not found'));

    renderWithRouter(['/?modal=itemDetail&id=missing']);

    await waitFor(() => {
      expect(screen.getByTestId('params').textContent).toBe('');
    });
  });

  it('updates URL when an item modal opens', async () => {
    vi.mocked(getItemMetadata).mockResolvedValue({
      metadata: {
        identifier: 'bar-id',
        title: 'Bar Item',
        publicdate: '2021-01-01',
        mediatype: MediaType.Audio,
      },
      files: [],
    });

    renderWithRouter(['/']);
    expect(screen.getByTestId('params').textContent).toBe('');

    act(() => {
      getDefaultStore().set(modalAtom, {
        type: 'itemDetail',
        item: {
          identifier: 'bar-id',
          title: 'Bar Item',
          publicdate: '2021-01-01',
          mediatype: MediaType.Audio,
        },
      });
    });

    await waitFor(() => {
      expect(screen.getByTestId('params').textContent).toBe('modal=itemDetail&id=bar-id');
    });
  });

  it('removes modal params when the modal is closed', () => {
    renderWithRouter(['/?modal=commandPalette']);
    expect(screen.getByTestId('params').textContent).toBe('modal=commandPalette');

    act(() => {
      getDefaultStore().set(modalAtom, { type: 'none' });
    });

    expect(screen.getByTestId('params').textContent).toBe('');
  });

  it('ignores unsupported modal types in the URL', () => {
    renderWithRouter(['/?modal=confirmation']);
    expect(screen.getByTestId('modal').textContent).toBe(
      JSON.stringify({ type: 'none' } as ModalState),
    );
    expect(screen.getByTestId('params').textContent).toBe('');
  });

  it('keeps uploaderDetail active and clears modal params when selecting an uploader from item details', async () => {
    vi.mocked(getItemMetadata).mockResolvedValue(mockMetadata);
    getDefaultStore().set(activeViewAtom, 'explore');
    getDefaultStore().set(selectedProfileAtom, null);

    function UploaderNavigationHarness() {
      useUrlSync();
      useModalUrlSync();
      const activeView = useAtomValue(activeViewAtom);
      const selectedProfile = useAtomValue(selectedProfileAtom);
      const modal = useAtomValue(modalAtom);
      const setModal = useSetAtom(modalAtom);
      const [searchParams] = useSearchParams();
      const navigation = useNavigation();

      return (
        <div>
          <div data-testid="view">{activeView}</div>
          <div data-testid="profile">{selectedProfile?.searchIdentifier ?? ''}</div>
          <div data-testid="modal-type">{modal.type}</div>
          <div data-testid="params">{searchParams.toString()}</div>
          <button
            type="button"
            data-testid="select-uploader"
            onClick={() => {
              setModal({ type: 'none' });
              navigation.navigateToUploader('curator@archive.org');
            }}
          >
            Select uploader
          </button>
          <button
            type="button"
            data-testid="select-creator"
            onClick={() => {
              setModal({ type: 'none' });
              navigation.navigateToCreator('NASA');
            }}
          >
            Select creator
          </button>
        </div>
      );
    }

    render(
      <MemoryRouter initialEntries={['/?modal=itemDetail&id=foo-id']}>
        <UploaderNavigationHarness />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('modal-type').textContent).toBe('itemDetail');
    });

    act(() => {
      screen.getByTestId('select-uploader').click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('modal-type').textContent).toBe('none');
      expect(screen.getByTestId('view').textContent).toBe('uploaderDetail');
      expect(screen.getByTestId('profile').textContent).toBe('curator@archive.org');
      const params = new URLSearchParams(screen.getByTestId('params').textContent ?? '');
      expect(params.get('view')).toBe('uploaderDetail');
      expect(params.get('modal')).toBeNull();
      expect(params.get('id')).toBeNull();
    });
  });

  it('keeps uploaderDetail active when selecting a creator from an item modal opened on another view', async () => {
    vi.mocked(getItemMetadata).mockResolvedValue(mockMetadata);
    getDefaultStore().set(activeViewAtom, 'movies');
    getDefaultStore().set(selectedProfileAtom, null);

    function CreatorNavigationHarness() {
      useUrlSync();
      useModalUrlSync();
      const activeView = useAtomValue(activeViewAtom);
      const selectedProfile = useAtomValue(selectedProfileAtom);
      const modal = useAtomValue(modalAtom);
      const setModal = useSetAtom(modalAtom);
      const [searchParams] = useSearchParams();
      const navigation = useNavigation();

      return (
        <div>
          <div data-testid="view">{activeView}</div>
          <div data-testid="profile">{selectedProfile?.searchIdentifier ?? ''}</div>
          <div data-testid="modal-type">{modal.type}</div>
          <div data-testid="params">{searchParams.toString()}</div>
          <button
            type="button"
            data-testid="select-creator"
            onClick={() => {
              setModal({ type: 'none' });
              navigation.navigateToCreator('NASA');
            }}
          >
            Select creator
          </button>
        </div>
      );
    }

    render(
      <MemoryRouter initialEntries={['/?view=movies&modal=itemDetail&id=foo-id']}>
        <CreatorNavigationHarness />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('modal-type').textContent).toBe('itemDetail');
    });

    act(() => {
      screen.getByTestId('select-creator').click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('modal-type').textContent).toBe('none');
      expect(screen.getByTestId('view').textContent).toBe('uploaderDetail');
      expect(screen.getByTestId('profile').textContent).toBe('NASA');
      const params = new URLSearchParams(screen.getByTestId('params').textContent ?? '');
      expect(params.get('view')).toBe('uploaderDetail');
      expect(params.get('modal')).toBeNull();
      expect(params.get('id')).toBeNull();
    });
  });
});
