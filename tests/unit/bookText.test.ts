import { afterEach, expect, it, vi } from 'vitest';
import { getItemMetadata, getItemPlainText } from '@/services/archiveService';

vi.mock('@/services/cacheService', () => ({ metadataCache: { get: vi.fn(), set: vi.fn() } }));

const metadataWith = (...names: string[]) => ({
  metadata: { identifier: 'book', title: 'Book', mediatype: 'texts', publicdate: '2020-01-01' },
  files: names.map((name) => ({ name, format: 'Text', source: 'original' })),
});
const answerWith = (metadata: object) => {
  const request = vi.fn(async (url: string) =>
    String(url).includes('/metadata/')
      ? Response.json(metadata)
      : new Response(' Line one\r\nLine two '),
  );
  vi.stubGlobal('fetch', request);
  return request;
};

afterEach(() => vi.unstubAllGlobals());

it.each([
  ['the recognized text', ['notes.txt', 'scan 1_djvu.txt'], 'scan%201_djvu.txt'],
  ['an uploaded text', ['book_meta.txt', 'book.pdf', 'texts/19033.txt'], 'texts/19033.txt'],
])('loads %s from the address for other websites', async (_name, files, path) => {
  const request = answerWith(metadataWith(...files));
  expect(await getItemPlainText('book')).toBe('Line one\nLine two');
  expect(String(request.mock.calls[1][0])).toBe(`https://archive.org/cors/book/${path}`);
});

it('says so when the text is empty', async () => {
  const request = answerWith(metadataWith('book.txt'));
  request.mockResolvedValueOnce(Response.json(metadataWith('book.txt')));
  request.mockResolvedValueOnce(new Response(' \r\n '));
  await expect(getItemPlainText('book')).rejects.toMatchObject({
    i18nKey: 'common:serviceErrors.archiveNoText',
  });
});

it('says so when there is no text', async () => {
  answerWith(metadataWith('book.pdf'));
  await expect(getItemPlainText('book')).rejects.toMatchObject({
    i18nKey: 'common:serviceErrors.archiveNoText',
  });
});

it('tries again when the transfer breaks off in the middle', async () => {
  const request = answerWith(metadataWith('book_djvu.txt'));
  const broken = new Response('Line');
  broken.arrayBuffer = () => Promise.reject(new TypeError('network error'));
  request.mockResolvedValueOnce(Response.json(metadataWith('book_djvu.txt')));
  request.mockResolvedValueOnce(broken);
  expect(await getItemPlainText('book')).toBe('Line one\nLine two');
  expect(request).toHaveBeenCalledTimes(3);
});

it('refuses to fetch OCR plain text for access-restricted books even if a txt file is listed', async () => {
  const restrictedMeta = {
    metadata: {
      identifier: 'restricted-book',
      title: 'Restricted Book',
      mediatype: 'texts',
      publicdate: '2020-01-01',
      'access-restricted-item': 'true',
    },
    files: [{ name: 'restricted-book_djvu.txt', format: 'DjVuTXT', source: 'derivative' }],
  };
  const request = answerWith(restrictedMeta);

  await expect(getItemPlainText('restricted-book')).rejects.toMatchObject({
    statusCode: 403,
    i18nKey: 'common:serviceErrors.archiveLocked',
  });
  expect(request).toHaveBeenCalledTimes(1);
});

it('passes cache no-store when forceRefresh is requested so the service worker cache is bypassed', async () => {
  const request = answerWith(metadataWith('book_djvu.txt'));
  await getItemMetadata('book', { forceRefresh: true });
  expect(request).toHaveBeenCalledWith(
    'https://archive.org/metadata/book',
    expect.objectContaining({ cache: 'no-store' }),
  );
});

it('ignores private txt files when selecting public plain text', async () => {
  const privateOnlyMeta = {
    metadata: {
      identifier: 'private-book',
      title: 'Private',
      mediatype: 'texts',
      publicdate: '2020-01-01',
    },
    files: [
      { name: 'private-book_djvu.txt', format: 'DjVuTXT', source: 'derivative', private: 'true' },
    ],
  };
  const request = answerWith(privateOnlyMeta);

  await expect(getItemPlainText('private-book')).rejects.toMatchObject({
    statusCode: 404,
    i18nKey: 'common:serviceErrors.archiveNoText',
  });
  expect(request).toHaveBeenCalledTimes(1);
});

it.each([
  ['UTF-8', [0xc3, 0xbc]],
  ['UTF-8 with a mark at its beginning', [0xef, 0xbb, 0xbf, 0xc3, 0xbc]],
  ['Latin-1, like the older files of Project Gutenberg', [0xfc]],
])('reads the umlauts of a text in %s', async (_name, bytes) => {
  const request = answerWith(metadataWith('book.txt'));
  request.mockResolvedValueOnce(Response.json(metadataWith('book.txt')));
  request.mockResolvedValueOnce(new Response(new Uint8Array(bytes)));
  expect(await getItemPlainText('book')).toBe('ü');
});
