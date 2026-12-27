import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchDownload, offerFile } from '@/services/fileDownload';
import { archiveFileUrl, managedSize } from '@/utils/itemFacts';

describe('managed downloads', () => {
  it.each(['../x', 'x/./y', 'x//y', '/y', 'x/', 'x\\y', '\0', '\ud800'])(
    'rejects unsafe paths %j',
    (name) => {
      expect(archiveFileUrl('disk', name, 'cors')).toBeUndefined();
      expect(archiveFileUrl(name, 'x', 'download')).toBeUndefined();
    },
  );
  it.each([undefined, '', '-1', '1e3', '1.5', '8388609', ' 1', 'Infinity'])(
    'rejects size %j',
    (size) => expect(managedSize(size)).toBeUndefined(),
  );
  it.each([
    [null, '2'],
    ['a', '2'],
    ['abc', '2'],
    ['ab', null],
    ['ab', '3'],
    ['ab', '2x'],
  ])('rejects a missing, short, oversized or inconsistent response %j %j', async (body, length) => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(body, { headers: length ? { 'Content-Length': length } : {} }),
        ),
    );
    await expect(read(2)).rejects.toThrow();
  });
  function read(size: number) {
    return fetchDownload({
      identifier: 'disk',
      filename: 'f',
      expected: size,
      signal: new AbortController().signal,
      progress: vi.fn(),
    });
  }
  it('accepts a complete zero-byte stream with no-store privacy fetch options', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response('', { headers: { 'Content-Length': '0' } }));
    vi.stubGlobal('fetch', fetchMock);
    expect((await read(0)).size).toBe(0);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://archive.org/cors/disk/f',
      expect.objectContaining({
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      }),
    );
  });
  it('cancels the reader on overflow and releases the lock', async () => {
    const cancel = vi.fn();
    const body = new ReadableStream({
      start(c) {
        c.enqueue(new Uint8Array(4));
      },
      cancel,
    });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(body, { headers: { 'Content-Length': '2' } })),
    );
    await expect(read(2)).rejects.toThrow();
    expect(cancel).toHaveBeenCalledOnce();
    expect(body.locked).toBe(false);
  });
  it('releases the reader on network failure', async () => {
    const body = new ReadableStream({
      pull(c) {
        c.error(new Error('offline'));
      },
    });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(body, { headers: { 'Content-Length': '2' } })),
    );
    await expect(read(2)).rejects.toThrow();
    expect(body.locked).toBe(false);
  });
  it('cleans up the temporary link even if the click fails', () => {
    vi.useFakeTimers();
    const revoke = vi.fn();
    vi.stubGlobal(
      'URL',
      class extends URL {
        static createObjectURL = () => 'blob:test';
        static revokeObjectURL = revoke;
      },
    );
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      expect(this.download).toBe('ö.txt');
      throw new Error('blocked');
    });
    expect(() => offerFile(new Blob(), 'folder/ö.txt')).toThrow('blocked');
    expect(document.querySelector('a[download]')).toBeNull();
    vi.runAllTimers();
    expect(revoke).toHaveBeenCalledWith('blob:test');
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});
