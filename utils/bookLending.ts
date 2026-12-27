import {
  type ArchiveFile,
  type ArchiveItemSummary,
  type ArchiveMetadata,
  type BookLendingInfo,
  MediaType,
} from '@/types';

export const ARCHIVE_DETAILS_BASE = 'https://archive.org/details/';
export const OPEN_LIBRARY_EDITION_BASE = 'https://openlibrary.org/books/';
export const OPEN_LIBRARY_LOANS_URL = 'https://openlibrary.org/account/loans';
export const ARCHIVE_LENDING_HELP_URL =
  'https://help.archive.org/help/borrowing-from-the-lending-library/';
export const LENDING_COLLECTION = 'inlibrary';

const VALID_IDENTIFIER = /^[A-Za-z0-9._-]+$/;
const VALID_OPEN_LIBRARY_EDITION = /^OL[1-9]\d*M$/;
const LICENSE_OR_ENCRYPTED_EXT = /\.(?:lcpl|lcpdf|acsm)$/i;
const ENCRYPTED_NAME = /(?:_encrypted\.(?:pdf|epub)|_daisy\.zip)$/i;
const ENCRYPTED_FORMAT = /\b(?:encrypted|lcp|lcpdf|lcpl|adobe|acsm|protected daisy)\b/i;
const RESTRICTED_BOOK_CONTENT_EXT = /\.(?:txt|pdf|epub|djvu|mobi|azw3|cbz|cbr)$/i;
const RESTRICTED_BOOK_ARCHIVE_NAME = /(?:_jp2\.zip|_scandata\.xml|_abbyy\.gz|_hocr\.html)$/i;

export const buildArchiveDetailsUrl = (identifier: string): string | null => {
  const trimmed = identifier.trim();
  if (!trimmed || !VALID_IDENTIFIER.test(trimmed)) return null;
  return `${ARCHIVE_DETAILS_BASE}${encodeURIComponent(trimmed)}`;
};

/**
 * Extracts a single unambiguous Open Library edition identifier (`OL…M`) from IA metadata.
 * Rejects work (`OL…W`), author (`OL…A`), URLs, or multi-value ambiguous arrays.
 */
export const extractOpenLibraryEditionId = (
  raw: string | readonly string[] | undefined,
): string | null => {
  let candidate: string | undefined;
  if (typeof raw === 'string') {
    candidate = raw;
  } else if (Array.isArray(raw) && raw.length === 1 && typeof raw[0] === 'string') {
    candidate = raw[0];
  } else {
    return null;
  }

  const trimmed = candidate.trim();
  return VALID_OPEN_LIBRARY_EDITION.test(trimmed) ? trimmed : null;
};

export const buildOpenLibraryEditionUrl = (
  raw: string | readonly string[] | undefined,
): string | null => {
  const id = extractOpenLibraryEditionId(raw);
  return id ? `${OPEN_LIBRARY_EDITION_BASE}${id}` : null;
};

export const isInLendingCollection = (collection?: string | readonly string[]): boolean => {
  if (!collection) return false;
  const list = Array.isArray(collection) ? collection : [collection];
  return list.some((entry) => entry.trim().toLowerCase() === LENDING_COLLECTION);
};

/**
 * Determines whether an item is currently marked access-restricted for borrowing.
 * Fresh fetched metadata (`'true'` or `'false'`) overrides stale local summary flags so
 * previously restricted titles that later become public are not permanently locked.
 */
export const isItemRestricted = (
  item?: Pick<ArchiveItemSummary, 'access-restricted-item' | 'emulator'> | null,
  metadata?: ArchiveMetadata | null,
): boolean => {
  if (metadata?.metadata.emulator || item?.emulator) return false;
  const freshFlag = metadata?.metadata['access-restricted-item'];
  if (freshFlag === 'true') return true;
  if (freshFlag === 'false') return false;
  return item?.['access-restricted-item'] === 'true';
};

export const isPrivateArchiveFile = (file: Pick<ArchiveFile, 'private'>): boolean =>
  file.private === true || file.private === 'true';

export const isEncryptedOrLicenseFile = (file: Pick<ArchiveFile, 'name' | 'format'>): boolean => {
  const name = file.name.trim();
  const format = (file.format ?? '').trim();
  return (
    LICENSE_OR_ENCRYPTED_EXT.test(name) ||
    ENCRYPTED_NAME.test(name) ||
    ENCRYPTED_FORMAT.test(format)
  );
};

/**
 * Excludes private, encrypted, license, or restricted book-content files from direct or
 * background downloads while preserving public files on non-restricted items.
 */
export const isRestrictedBookFile = (
  file: Pick<ArchiveFile, 'name' | 'format' | 'private'>,
  itemRestricted: boolean,
): boolean => {
  if (isPrivateArchiveFile(file) || isEncryptedOrLicenseFile(file)) return true;
  if (!itemRestricted) return false;
  const name = file.name.trim();
  const format = (file.format ?? '').toLowerCase();
  if (RESTRICTED_BOOK_CONTENT_EXT.test(name) || RESTRICTED_BOOK_ARCHIVE_NAME.test(name)) {
    return true;
  }
  return (
    format.includes('pdf') ||
    format.includes('epub') ||
    format.includes('djvu') ||
    format.includes('daisy') ||
    format.includes('text') ||
    format.includes('ocr')
  );
};

export const resolveBookLendingInfo = (
  item: Pick<
    ArchiveItemSummary,
    'identifier' | 'mediatype' | 'collection' | 'access-restricted-item' | 'emulator'
  >,
  metadata?: ArchiveMetadata | null,
): BookLendingInfo => {
  const matchingMetadata =
    metadata && metadata.metadata.identifier === item.identifier ? metadata : null;
  const isBook = item.mediatype === MediaType.Texts;
  const isRestricted = isItemRestricted(item, matchingMetadata);
  const inLendingCollection =
    isInLendingCollection(matchingMetadata?.metadata.collection) ||
    isInLendingCollection(item.collection);
  const openLibraryEditionId = isBook
    ? extractOpenLibraryEditionId(matchingMetadata?.metadata.openlibrary_edition)
    : null;

  return {
    isBook,
    isRestricted,
    inLendingCollection,
    showLendingPanel: isBook && (isRestricted || inLendingCollection),
    detailsUrl: buildArchiveDetailsUrl(item.identifier),
    openLibraryEditionId,
    openLibraryEditionUrl: openLibraryEditionId
      ? `${OPEN_LIBRARY_EDITION_BASE}${openLibraryEditionId}`
      : null,
    loansUrl: OPEN_LIBRARY_LOANS_URL,
    helpUrl: ARCHIVE_LENDING_HELP_URL,
  };
};
