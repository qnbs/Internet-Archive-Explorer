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
const HAS_ALPHANUMERIC = /[A-Za-z0-9]/;
const VALID_OPEN_LIBRARY_EDITION = /^OL[1-9]\d*M$/;
const LICENSE_OR_ENCRYPTED_EXT = /\.(?:lcpl|lcpdf|acsm)$/i;
const ENCRYPTED_NAME = /_encrypted\.(?:pdf|epub)$/i;
const ENCRYPTED_FORMAT = /\b(?:encrypted|lcp|lcpdf|lcpl|adobe|acsm|protected daisy)\b/i;
const RESTRICTED_BOOK_CONTENT_EXT = /\.(?:txt|pdf|epub|djvu|mobi|azw3|cbz|cbr)$/i;
const RESTRICTED_BOOK_ARCHIVE_NAME = /(?:_jp2\.zip|_scandata\.xml|_abbyy\.gz|_hocr\.html)$/i;
const RESTRICTED_BOOK_FORMATS = ['pdf', 'epub', 'djvu', 'daisy', 'text', 'ocr'] as const;

export const buildArchiveDetailsUrl = (identifier: string): string | null => {
  const trimmed = identifier.trim();
  if (!VALID_IDENTIFIER.test(trimmed) || !HAS_ALPHANUMERIC.test(trimmed)) return null;
  return `${ARCHIVE_DETAILS_BASE}${encodeURIComponent(trimmed)}`;
};

const singleStringValue = (raw: string | readonly string[] | undefined): string | null => {
  if (typeof raw === 'string') return raw;
  if (!Array.isArray(raw) || raw.length !== 1) return null;
  return typeof raw[0] === 'string' ? raw[0] : null;
};

/**
 * Extracts a single unambiguous Open Library edition identifier (`OL…M`) from IA metadata.
 * Rejects work (`OL…W`), author (`OL…A`), URLs, or multi-value ambiguous arrays.
 */
export const extractOpenLibraryEditionId = (
  raw: string | readonly string[] | undefined,
): string | null => {
  const candidate = singleStringValue(raw)?.trim();
  return candidate && VALID_OPEN_LIBRARY_EDITION.test(candidate) ? candidate : null;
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

const hasBrowserEmulator = (
  item?: Pick<ArchiveItemSummary, 'emulator' | 'mediatype'> | null,
  metadata?: ArchiveMetadata | null,
): boolean => {
  const mediatype = metadata?.metadata.mediatype ?? item?.mediatype;
  if (mediatype !== MediaType.Software) return false;
  return Boolean(metadata?.metadata.emulator || item?.emulator);
};

/**
 * Determines whether an item is currently marked access-restricted for borrowing.
 * Fresh fetched metadata (`'true'` or `'false'`) overrides stale local summary flags so
 * previously restricted titles that later become public are not permanently locked.
 */
export const isItemRestricted = (
  item?: Pick<ArchiveItemSummary, 'access-restricted-item' | 'emulator' | 'mediatype'> | null,
  metadata?: ArchiveMetadata | null,
): boolean => {
  if (hasBrowserEmulator(item, metadata)) return false;
  const freshFlag = metadata?.metadata['access-restricted-item'];
  if (freshFlag !== undefined) return freshFlag === 'true';
  return item?.['access-restricted-item'] === 'true';
};

/**
 * What a card says about access. The archive marks crawl data, collections and games with the same
 * flag as lending books, but only books of the lending library can be borrowed.
 */
export const accessLabel = (
  item: Pick<
    ArchiveItemSummary,
    'access-restricted-item' | 'collection' | 'emulator' | 'mediatype'
  >,
): 'borrow' | 'restricted' | null => {
  if (item.mediatype === MediaType.Collection || !isItemRestricted(item)) return null;
  const isLendingBook =
    item.mediatype === MediaType.Texts && isInLendingCollection(item.collection);
  return isLendingBook ? 'borrow' : 'restricted';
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

const isBookContentFile = (file: Pick<ArchiveFile, 'name' | 'format'>): boolean => {
  const name = file.name.trim();
  if (RESTRICTED_BOOK_CONTENT_EXT.test(name) || RESTRICTED_BOOK_ARCHIVE_NAME.test(name)) {
    return true;
  }
  const format = (file.format ?? '').toLowerCase();
  return RESTRICTED_BOOK_FORMATS.some((keyword) => format.includes(keyword));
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
  return itemRestricted && isBookContentFile(file);
};

const metadataForIdentifier = (
  identifier: string,
  metadata?: ArchiveMetadata | null,
): ArchiveMetadata | null => (metadata?.metadata.identifier === identifier ? metadata : null);

const authoritativeCollection = (
  item: Pick<ArchiveItemSummary, 'collection'>,
  matching: ArchiveMetadata | null,
): string | readonly string[] | undefined =>
  matching?.metadata.collection !== undefined ? matching.metadata.collection : item.collection;

const openLibraryUrlFor = (editionId: string | null): string | null =>
  editionId ? `${OPEN_LIBRARY_EDITION_BASE}${editionId}` : null;

export const resolveBookLendingInfo = (
  item: Pick<
    ArchiveItemSummary,
    'identifier' | 'mediatype' | 'collection' | 'access-restricted-item' | 'emulator'
  >,
  metadata?: ArchiveMetadata | null,
): BookLendingInfo => {
  const matching = metadataForIdentifier(item.identifier, metadata);
  const isBook = item.mediatype === MediaType.Texts;
  const isRestricted = isItemRestricted(item, matching);
  const inLendingCollection = isInLendingCollection(authoritativeCollection(item, matching));
  const openLibraryEditionId = isBook
    ? extractOpenLibraryEditionId(matching?.metadata.openlibrary_edition)
    : null;

  return {
    isBook,
    isRestricted,
    inLendingCollection,
    showLendingPanel: isBook && (isRestricted || inLendingCollection),
    detailsUrl: buildArchiveDetailsUrl(item.identifier),
    openLibraryEditionId,
    openLibraryEditionUrl: openLibraryUrlFor(openLibraryEditionId),
    loansUrl: OPEN_LIBRARY_LOANS_URL,
    helpUrl: ARCHIVE_LENDING_HELP_URL,
  };
};
