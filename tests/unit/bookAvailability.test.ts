import { describe, expect, it } from 'vitest';
import type { ArchiveMetadata } from '@/types';
import { MediaType } from '@/types';
import { assessBookSource } from '@/utils/bookAvailability';

const baseMetadata = (
  files: ArchiveMetadata['files'],
  extra: Partial<ArchiveMetadata['metadata']> = {},
): ArchiveMetadata => ({
  metadata: {
    identifier: 'book/id 1',
    title: 'Sample Book',
    publicdate: '2020-01-01T00:00:00Z',
    mediatype: MediaType.Texts,
    ...extra,
  },
  files,
});

describe('bookAvailability (#128)', () => {
  it('reports unknown status when metadata has not loaded yet', () => {
    const result = assessBookSource('book/id 1', null);
    expect(result.status).toBe('unknown');
    expect(result.isRestricted).toBe(false);
    expect(result.detailsUrl).toBe('https://archive.org/details/book%2Fid%201');
  });

  it('prefers _djvu.txt OCR text and lists available PDF/EPUB formats', () => {
    const result = assessBookSource(
      'book-1',
      baseMetadata([
        { name: 'book-1.pdf', source: 'original', format: 'Text PDF' },
        { name: 'book-1_djvu.txt', source: 'derivative', format: 'DjVuTXT' },
        { name: 'book-1.epub', source: 'derivative', format: 'EPUB' },
      ]),
    );
    expect(result.status).toBe('plainTextReady');
    expect(result.plainTextFile).toBe('book-1_djvu.txt');
    expect(result.ebookFormats).toEqual(['PDF', 'EPUB']);
  });

  it('flags access-restricted lending items honestly without implying readability', () => {
    const result = assessBookSource(
      'loan-book',
      baseMetadata([{ name: 'loan_djvu.txt', source: 'derivative', format: 'DjVuTXT' }], {
        'access-restricted-item': 'true',
      }),
    );
    expect(result.status).toBe('restricted');
    expect(result.isRestricted).toBe(true);
  });

  it('distinguishes files-only books (including _meta.txt) from items with no readable book files', () => {
    const pdfAndMetaTxt = assessBookSource(
      'pdf-only',
      baseMetadata([
        { name: 'scan.pdf', source: 'original', format: 'Image Container PDF' },
        { name: 'pdf-only_meta.txt', source: 'metadata', format: 'Text' },
      ]),
    );
    expect(pdfAndMetaTxt.status).toBe('filesOnly');
    expect(pdfAndMetaTxt.plainTextFile).toBeNull();
    expect(pdfAndMetaTxt.ebookFormats).toEqual(['PDF']);

    const empty = assessBookSource(
      'meta-only',
      baseMetadata([
        { name: 'meta.xml', source: 'metadata', format: 'Metadata' },
        { name: 'book_meta.txt', source: 'metadata', format: 'Text' },
      ]),
    );
    expect(empty.status).toBe('unavailable');
    expect(empty.plainTextFile).toBeNull();
    expect(empty.ebookFormats).toEqual([]);
  });
});
