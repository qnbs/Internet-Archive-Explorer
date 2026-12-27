import { describe, expect, it } from 'vitest';
import { type ArchiveItemSummary, type ArchiveMetadata, MediaType } from '@/types';
import { assessBookSource } from '@/utils/bookAvailability';
import {
  buildBooksDiscoveryQuery,
  DEFAULT_BOOK_FILTERS,
  hasActiveBookFilters,
} from '@/utils/bookDiscovery';
import {
  buildArchiveDetailsUrl,
  buildOpenLibraryEditionUrl,
  extractOpenLibraryEditionId,
  isInLendingCollection,
  isItemRestricted,
  isRestrictedBookFile,
  resolveBookLendingInfo,
} from '@/utils/bookLending';

const baseBook: ArchiveItemSummary = {
  identifier: 'sample_lending_book_01',
  title: 'Sample Lending Book',
  publicdate: '2021-01-01T00:00:00Z',
  mediatype: MediaType.Texts,
  'access-restricted-item': 'true',
};

const baseMetadata: ArchiveMetadata = {
  metadata: {
    identifier: 'sample_lending_book_01',
    title: 'Sample Lending Book',
    publicdate: '2021-01-01T00:00:00Z',
    mediatype: MediaType.Texts,
    collection: ['inlibrary', 'internetarchivebooks'],
    openlibrary_edition: 'OL1234567M',
    'access-restricted-item': 'true',
  },
  files: [
    { name: 'sample_djvu.txt', source: 'derivative', format: 'DjVuTXT' },
    { name: 'sample_encrypted.pdf', source: 'derivative', format: 'LCP Encrypted PDF' },
  ],
};

describe('bookLending utilities (#143)', () => {
  it('validates archive.org details URLs and rejects malformed identifiers', () => {
    expect(buildArchiveDetailsUrl('sample_book-1.0')).toBe(
      'https://archive.org/details/sample_book-1.0',
    );
    expect(buildArchiveDetailsUrl('')).toBeNull();
    expect(buildArchiveDetailsUrl('.')).toBeNull();
    expect(buildArchiveDetailsUrl('..')).toBeNull();
    expect(buildArchiveDetailsUrl('../evil')).toBeNull();
    expect(buildArchiveDetailsUrl('has spaces')).toBeNull();
  });

  it('extracts only a single unambiguous Open Library edition ID (OL…M)', () => {
    expect(extractOpenLibraryEditionId('OL1234567M')).toBe('OL1234567M');
    expect(extractOpenLibraryEditionId(['  OL99M  '])).toBe('OL99M');
    expect(buildOpenLibraryEditionUrl('OL42M')).toBe('https://openlibrary.org/books/OL42M');

    expect(extractOpenLibraryEditionId('OL12345W')).toBeNull();
    expect(extractOpenLibraryEditionId('OL12345A')).toBeNull();
    expect(extractOpenLibraryEditionId('OL0123M')).toBeNull();
    expect(extractOpenLibraryEditionId('https://openlibrary.org/books/OL123M')).toBeNull();
    expect(extractOpenLibraryEditionId(['OL123M', 'OL456M'])).toBeNull();
    expect(extractOpenLibraryEditionId([])).toBeNull();
    expect(extractOpenLibraryEditionId(undefined)).toBeNull();
  });

  it('detects lending collection membership across string and array metadata', () => {
    expect(isInLendingCollection('inlibrary')).toBe(true);
    expect(isInLendingCollection(['americana', 'InLibrary'])).toBe(true);
    expect(isInLendingCollection(['gutenberg'])).toBe(false);
    expect(isInLendingCollection(undefined)).toBe(false);
  });

  it('allows fresh metadata access-restricted-item="false" to unlock stale local flag', () => {
    const unlockedMetadata: ArchiveMetadata = {
      ...baseMetadata,
      metadata: { ...baseMetadata.metadata, 'access-restricted-item': 'false' },
    };
    expect(isItemRestricted(baseBook, null)).toBe(true);
    expect(isItemRestricted(baseBook, baseMetadata)).toBe(true);
    expect(isItemRestricted(baseBook, unlockedMetadata)).toBe(false);
    expect(
      isItemRestricted(
        { 'access-restricted-item': 'true', emulator: 'dosbox', mediatype: MediaType.Software },
        {
          ...baseMetadata,
          metadata: {
            ...baseMetadata.metadata,
            mediatype: MediaType.Software,
            emulator: 'dosbox',
          },
        },
      ),
    ).toBe(false);
    expect(
      isItemRestricted(
        { 'access-restricted-item': 'true', emulator: 'dosbox', mediatype: MediaType.Texts },
        {
          ...baseMetadata,
          metadata: {
            ...baseMetadata.metadata,
            mediatype: MediaType.Texts,
            emulator: 'dosbox',
          },
        },
      ),
    ).toBe(true);
  });

  it('uses matching refreshed metadata collection as authority over stale summary collection', () => {
    const staleSummary: ArchiveItemSummary = {
      ...baseBook,
      collection: ['inlibrary'],
    };
    const refreshedPublicMetadata: ArchiveMetadata = {
      ...baseMetadata,
      metadata: {
        ...baseMetadata.metadata,
        collection: ['gutenberg'],
        'access-restricted-item': 'false',
      },
    };
    const info = resolveBookLendingInfo(staleSummary, refreshedPublicMetadata);
    expect(info.isRestricted).toBe(false);
    expect(info.inLendingCollection).toBe(false);
    expect(info.showLendingPanel).toBe(false);
  });

  it('never links a foreign Open Library edition when metadata identifier mismatches', () => {
    const mismatched: ArchiveMetadata = {
      ...baseMetadata,
      metadata: {
        ...baseMetadata.metadata,
        identifier: 'other_book_id',
        openlibrary_edition: 'OL7777M',
      },
    };
    const info = resolveBookLendingInfo(baseBook, mismatched);
    expect(info.openLibraryEditionId).toBeNull();
    expect(info.openLibraryEditionUrl).toBeNull();
    expect(info.detailsUrl).toBe('https://archive.org/details/sample_lending_book_01');
  });

  it('hides lending panel for normal public books and non-books', () => {
    const publicBook: ArchiveItemSummary = {
      identifier: 'public_classic',
      title: 'Public Classic',
      publicdate: '2020-01-01',
      mediatype: MediaType.Texts,
      'access-restricted-item': 'false',
    };
    const videoItem: ArchiveItemSummary = {
      identifier: 'restricted_video',
      title: 'Film',
      publicdate: '2020-01-01',
      mediatype: MediaType.Movies,
      'access-restricted-item': 'true',
    };

    expect(resolveBookLendingInfo(publicBook, null).showLendingPanel).toBe(false);
    expect(resolveBookLendingInfo(videoItem, null).showLendingPanel).toBe(false);
  });

  it('classifies private, encrypted, license, and restricted book files conservatively', () => {
    expect(isRestrictedBookFile({ name: 'book.lcpdf', format: 'LCP PDF' }, false)).toBe(true);
    expect(isRestrictedBookFile({ name: 'book.lcpl', format: 'LCP License' }, false)).toBe(true);
    expect(isRestrictedBookFile({ name: 'book.acsm', format: 'Adobe' }, false)).toBe(true);
    expect(isRestrictedBookFile({ name: 'book_encrypted.epub', format: 'EPUB' }, false)).toBe(true);
    expect(
      isRestrictedBookFile({ name: 'notes.txt', format: 'Text', private: 'true' }, false),
    ).toBe(true);
    expect(isRestrictedBookFile({ name: 'book_daisy.zip', format: 'Protected DAISY' }, false)).toBe(
      true,
    );
    expect(
      isRestrictedBookFile({ name: 'book_daisy.zip', format: 'Daisy', private: false }, false),
    ).toBe(false);
    expect(isRestrictedBookFile({ name: 'book_djvu.txt', format: 'DjVuTXT' }, true)).toBe(true);
    expect(isRestrictedBookFile({ name: 'book_djvu.txt', format: 'DjVuTXT' }, false)).toBe(false);
  });

  it('preserves public unencrypted DAISY files in assessBookSource', () => {
    const publicDaisyMeta: ArchiveMetadata = {
      metadata: {
        identifier: 'public_daisy_book',
        title: 'Public DAISY Book',
        publicdate: '2020-01-01',
        mediatype: MediaType.Texts,
        'access-restricted-item': 'false',
      },
      files: [{ name: 'public_daisy.zip', source: 'derivative', format: 'DAISY', private: false }],
    };
    const assessed = assessBookSource('public_daisy_book', publicDaisyMeta);
    expect(assessed.status).toBe('filesOnly');
    expect(assessed.ebookFormats).toEqual(['DAISY']);
  });

  it('composes lendingOnly filter without adding the public shelf collection clause', () => {
    expect(hasActiveBookFilters({ ...DEFAULT_BOOK_FILTERS, lendingOnly: true })).toBe(true);
    expect(buildBooksDiscoveryQuery({ ...DEFAULT_BOOK_FILTERS, lendingOnly: true })).toBe(
      'mediatype:texts AND collection:inlibrary',
    );
    expect(
      buildBooksDiscoveryQuery({
        query: 'botany',
        language: 'German',
        yearStart: 1920,
        yearEnd: 1950,
        sort: 'popular',
        lendingOnly: true,
      }),
    ).toBe(
      'mediatype:texts AND collection:inlibrary AND (title:("botany") OR creator:("botany") OR "botany") AND language:("German" OR "de" OR "deu" OR "ger" OR "Deutsch") AND year:[1920 TO 1950]',
    );
  });

  it('reports restricted status honestly without leaking OCR filenames in assessBookSource', () => {
    const assessed = assessBookSource(baseBook.identifier, baseMetadata, baseBook);
    expect(assessed.status).toBe('restricted');
    expect(assessed.isRestricted).toBe(true);
    expect(assessed.plainTextFile).toBeNull();
    expect(assessed.ebookFormats).toEqual([]);
  });
});
