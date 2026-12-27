import { act, fireEvent, render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { afterEach, expect, it, vi } from 'vitest';
import { DownloadManager } from '@/components/DownloadManager';
import { ItemDetailFilesTab } from '@/components/ItemDetailFilesTab';
import { downloadQueueAtom, recoverDownloadsAtom, removeDownloadAtom } from '@/store/downloads';
import type { ArchiveFile } from '@/types';

vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ t: (key: string) => key }) }));

it('shows all files and fewer again, and the focus stays on the button', () => {
  const files = Array.from({ length: 30 }, (_, index) => ({
    name: `${index}.txt`,
    format: 'Text',
  }));
  render(<ItemDetailFilesTab files={files as ArchiveFile[]} itemIdentifier="many" />);
  expect(screen.getAllByRole('link')).toHaveLength(20);

  const button = screen.getByRole('button');
  button.focus();
  fireEvent.click(button);
  expect(screen.getAllByRole('link')).toHaveLength(30);
  expect(document.activeElement).toBe(screen.getByRole('button'));

  fireEvent.click(screen.getByRole('button'));
  expect(screen.getAllByRole('link')).toHaveLength(20);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('shows one retryable row for a missing body even after two clicks', async () => {
  const fetchFile = vi
    .fn()
    .mockResolvedValue(new Response(null, { status: 200, headers: { 'Content-Length': '2' } }));
  vi.stubGlobal('fetch', fetchFile);
  const create = vi.fn();
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = create;
    },
  );
  render(
    <Provider>
      <ItemDetailFilesTab
        files={[{ source: 'original', name: 'side a/Ö #1%.txt', format: 'Text', size: '2' }]}
        itemIdentifier="disk 1"
      />
      <DownloadManager />
    </Provider>,
  );
  const file = screen.getByRole('button', { name: /Ö/ });
  fireEvent.click(file);
  fireEvent.click(file);
  expect(await screen.findByText('downloads:failed')).toBeTruthy();
  expect(screen.getByRole('button', { name: /downloads:retry/ })).toBeTruthy();
  expect(fetchFile).toHaveBeenCalledTimes(1);
  expect(fetchFile.mock.calls[0][0]).toBe(
    'https://archive.org/cors/disk%201/side%20a/%C3%96%20%231%25.txt',
  );
  expect(create).not.toHaveBeenCalled();
});

const small = { name: 'file.txt', size: '2', source: 'original', format: 'Text' };
function setup() {
  const store = createStore();
  render(
    <Provider store={store}>
      <ItemDetailFilesTab files={[small]} itemIdentifier="disk" />
    </Provider>,
  );
  const start = () => fireEvent.click(screen.getByRole('button', { name: /file.txt/ }));
  return { store, start };
}

it('does not fetch when all 120 slots are active and recovers interrupted history', () => {
  const fetchFile = vi.fn();
  vi.stubGlobal('fetch', fetchFile);
  const { store, start } = setup();
  store.set(
    downloadQueueAtom,
    Array.from({ length: 120 }, (_, i) => ({
      id: String(i),
      identifier: 'x',
      filename: String(i),
      url: '',
      title: '',
      status: 'downloading',
      downloadedBytes: 0,
      addedAt: i,
    })),
  );
  start();
  expect(fetchFile).not.toHaveBeenCalled();
  store.set(recoverDownloadsAtom);
  expect(store.get(downloadQueueAtom).every((row) => row.status === 'error')).toBe(true);
});

it('ignores a late response after removal and restart', async () => {
  const fetchFile = vi.fn();
  let finish: (response: Response) => void = () => undefined;
  fetchFile
    .mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    )
    .mockReturnValueOnce(new Promise(() => undefined));
  vi.stubGlobal('fetch', fetchFile);
  const { store, start } = setup();
  start();
  const id = store.get(downloadQueueAtom)[0].id;
  store.set(removeDownloadAtom, id);
  expect(fetchFile.mock.calls[0][1].signal.aborted).toBe(true);
  start();
  await act(async () => finish(new Response(null)));
  expect(store.get(downloadQueueAtom)[0].status).toBe('downloading');
  store.set(removeDownloadAtom, id);
});

it('cancels an active download in place with retry and direct link available', async () => {
  const fetchFile = vi
    .fn()
    .mockReturnValueOnce(new Promise(() => undefined))
    .mockResolvedValueOnce(new Response('ok', { status: 200, headers: { 'Content-Length': '2' } }));
  vi.stubGlobal('fetch', fetchFile);
  const create = vi.fn(() => 'blob:ok');
  const revoke = vi.fn();
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = create;
      static revokeObjectURL = revoke;
    },
  );
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

  render(
    <Provider>
      <ItemDetailFilesTab files={[small]} itemIdentifier="disk" />
      <DownloadManager />
    </Provider>,
  );

  fireEvent.click(screen.getByRole('button', { name: /file.txt/ }));
  const cancelBtn = await screen.findByRole('button', { name: /downloads:cancelFile/ });
  fireEvent.click(cancelBtn);

  expect(fetchFile.mock.calls[0][1].signal.aborted).toBe(true);
  expect(await screen.findByText('downloads:cancelled')).toBeTruthy();
  const retryBtn = screen.getByRole('button', { name: /downloads:retryFile/ });
  fireEvent.click(retryBtn);

  expect(await screen.findByText('downloads:done')).toBeTruthy();
  expect(fetchFile).toHaveBeenCalledTimes(2);
  expect(create).toHaveBeenCalledTimes(1);
});

it('routes large and unknown-size files to direct links without managed fetch', () => {
  const fetchFile = vi.fn();
  vi.stubGlobal('fetch', fetchFile);
  render(
    <Provider>
      <ItemDetailFilesTab
        files={[
          { name: 'movie.mp4', format: 'MPEG4', size: '99999999', source: 'original' },
          { name: 'unknown.bin', format: 'Binary', source: 'original' },
        ]}
        itemIdentifier="big-item"
      />
    </Provider>,
  );
  expect(screen.queryByRole('button')).toBeNull();
  const links = screen.getAllByRole('link');
  expect(links).toHaveLength(2);
  expect(links[0].getAttribute('href')).toBe('https://archive.org/download/big-item/movie.mp4');
  expect(links[1].getAttribute('href')).toBe('https://archive.org/download/big-item/unknown.bin');
  expect(fetchFile).not.toHaveBeenCalled();
});

it('keeps a blocked third file direct link when a slot frees and lets the user start it', async () => {
  const fetchFile = vi
    .fn()
    .mockReturnValueOnce(new Promise(() => undefined))
    .mockReturnValueOnce(new Promise(() => undefined))
    .mockResolvedValueOnce(new Response('ok', { status: 200, headers: { 'Content-Length': '2' } }));
  vi.stubGlobal('fetch', fetchFile);
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = () => 'blob:third';
      static revokeObjectURL = vi.fn();
    },
  );
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

  const files: ArchiveFile[] = [
    { name: 'one.txt', size: '2', source: 'original', format: 'Text' },
    { name: 'two.txt', size: '2', source: 'original', format: 'Text' },
    { name: 'three.txt', size: '2', source: 'original', format: 'Text' },
  ];
  render(
    <Provider>
      <ItemDetailFilesTab files={files} itemIdentifier="disk" />
      <DownloadManager />
    </Provider>,
  );

  fireEvent.click(screen.getByRole('button', { name: /one.txt/ }));
  fireEvent.click(screen.getByRole('button', { name: /two.txt/ }));
  fireEvent.click(screen.getByRole('button', { name: /three.txt/ }));

  expect(await screen.findByText('downloads:busy')).toBeTruthy();
  const alert = screen.getByRole('alert');
  expect(alert.querySelector('a')?.getAttribute('href')).toBe(
    'https://archive.org/download/disk/three.txt',
  );

  const cancelButtons = screen.getAllByRole('button', { name: /downloads:cancelFile/ });
  fireEvent.click(cancelButtons[0]);

  expect(await screen.findByText('downloads:slotReady')).toBeTruthy();
  expect(screen.getByRole('alert').querySelector('a')?.getAttribute('href')).toBe(
    'https://archive.org/download/disk/three.txt',
  );

  const startBlocked = screen.getByRole('alert').querySelector('button');
  expect(startBlocked).toBeTruthy();
  fireEvent.click(startBlocked as HTMLButtonElement);
  expect(await screen.findByText('downloads:done')).toBeTruthy();
  expect(fetchFile).toHaveBeenCalledTimes(3);
});

it('excludes private, encrypted, license, and restricted book files from direct downloads', () => {
  const fetchFile = vi.fn();
  vi.stubGlobal('fetch', fetchFile);

  const files: ArchiveFile[] = [
    { name: 'book_encrypted.pdf', format: 'LCP Encrypted PDF', size: '500', source: 'derivative' },
    { name: 'loan.lcpl', format: 'LCP License', size: '120', source: 'derivative' },
    {
      name: 'book_djvu.txt',
      format: 'DjVuTXT',
      size: '300',
      source: 'derivative',
      private: 'true',
    },
  ];

  render(
    <Provider>
      <ItemDetailFilesTab files={files} itemIdentifier="restricted-book-1" isRestricted />
    </Provider>,
  );

  expect(screen.queryByRole('button')).toBeNull();
  const links = screen.getAllByRole('link');
  expect(links).toHaveLength(3);
  for (const link of links) {
    expect(link.getAttribute('href')).toBe('https://archive.org/details/restricted-book-1');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  }
  expect(fetchFile).not.toHaveBeenCalled();
});

it('keeps public companion files downloadable on restricted non-books while still blocking private files', () => {
  const files: ArchiveFile[] = [
    { name: 'readme.txt', format: 'Text', size: '50', source: 'original' },
    {
      name: 'public_daisy.zip',
      format: 'Daisy',
      size: '500',
      source: 'derivative',
      private: false,
    },
    { name: 'secret.txt', format: 'Text', size: '50', source: 'original', private: 'true' },
  ];

  render(
    <Provider>
      <ItemDetailFilesTab
        files={files}
        itemIdentifier="restricted-film-1"
        isRestricted
        isBook={false}
      />
    </Provider>,
  );

  expect(screen.getByRole('button', { name: /readme.txt/ })).toBeTruthy();
  expect(screen.getByRole('button', { name: /public_daisy.zip/ })).toBeTruthy();
  expect(screen.queryByRole('button', { name: /secret.txt/ })).toBeNull();
});
