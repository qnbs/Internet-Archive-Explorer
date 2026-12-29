import type {
  ArchiveFile,
  ArchiveItemSummary,
  ArchiveMetadata,
  BookSourceAssessment,
} from '@/types';
import {
  isEncryptedOrLicenseFile,
  isItemRestricted,
  isPrivateArchiveFile,
} from '@/utils/bookLending';

/** Whether everybody can load it without an account. */
export const isOpenFile = (file: ArchiveFile): boolean =>
  !isPrivateArchiveFile(file) && !isEncryptedOrLicenseFile(file);

/**
 * Selects the public plain-text file that Scriptorium's `getItemPlainText` loads.
 * Explicitly excludes Archive.org `*_meta.txt` metadata files, private/encrypted files,
 * and prefers `*_djvu.txt`.
 */
export const findPlainTextFile = (files: readonly ArchiveFile[] = []): string | null => {
  const texts = files.filter(
    (file) => isOpenFile(file) && /\.txt$/i.test(file.name) && !/_meta\.txt$/i.test(file.name),
  );
  const scanned = texts.find(({ name }) => /_djvu\.txt$/i.test(name));
  return (scanned ?? texts[0])?.name ?? null;
};

/** What is only there if a book was scanned. Its recognized text ends with `_djvu.txt`. */
const PAGES =
  /(?:_scandata\.xml|_djvu\.txt|_(?:jp2|tif|images)\.(?:zip|tar)|\.(?:pdf|djvu|cbz|cbr))$/i;

/**
 * Whether a book has only text, such as the ones of Project Gutenberg. The reader of the archive
 * shows pages, so it stays empty for them.
 */
export const isTextOnly = (files: readonly ArchiveFile[] = []): boolean =>
  !files.some((file) => isOpenFile(file) && PAGES.test(file.name)) &&
  findPlainTextFile(files) !== null;

/** Whether pictures lie next to the text. The reader of the archive shows them one by one. */
export const hasLoosePictures = (files: readonly ArchiveFile[] = []): boolean =>
  files.some(
    (file) =>
      isOpenFile(file) &&
      /\.(?:jpe?g|png|gif)$/i.test(file.name) &&
      !/_thumb\.jpg$/i.test(file.name),
  );

const EBOOK_FORMAT_RULES: readonly { label: string; formatToken: string; ext?: string }[] = [
  { label: 'PDF', formatToken: 'pdf', ext: '.pdf' },
  { label: 'EPUB', formatToken: 'epub', ext: '.epub' },
  { label: 'DAISY', formatToken: 'daisy' },
];

const matchesEbookRule = (
  format: string,
  name: string,
  rule: (typeof EBOOK_FORMAT_RULES)[number],
): boolean => format.includes(rule.formatToken) || Boolean(rule.ext && name.endsWith(rule.ext));

const collectEbookFormats = (files: readonly ArchiveFile[]): string[] => {
  const found = new Set<string>();
  const publicFiles = files.filter(isOpenFile);
  for (const file of publicFiles) {
    const format = (file.format ?? '').toLowerCase();
    const name = file.name.toLowerCase();
    for (const rule of EBOOK_FORMAT_RULES) {
      if (matchesEbookRule(format, name, rule)) found.add(rule.label);
    }
  }
  return Array.from(found);
};

/**
 * Determines factual source availability for a book from fetched metadata.
 * Never infers rights or guaranteed readability beyond the files and access flags reported.
 */
export const assessBookSource = (
  identifier: string,
  metadata?: ArchiveMetadata | null,
  fallbackItem?: Pick<
    ArchiveItemSummary,
    'access-restricted-item' | 'emulator' | 'mediatype'
  > | null,
): BookSourceAssessment => {
  const detailsUrl = `https://archive.org/details/${encodeURIComponent(identifier)}`;

  if (!metadata) {
    const isRestricted = isItemRestricted(fallbackItem, null);
    return {
      status: isRestricted ? 'restricted' : 'unknown',
      isRestricted,
      plainTextFile: null,
      ebookFormats: [],
      detailsUrl,
    };
  }

  const isRestricted = isItemRestricted(fallbackItem, metadata);
  const files = metadata.files ?? [];
  const plainTextFile = isRestricted ? null : findPlainTextFile(files);
  const ebookFormats = isRestricted ? [] : collectEbookFormats(files);

  if (isRestricted) {
    return {
      status: 'restricted',
      isRestricted: true,
      plainTextFile: null,
      ebookFormats: [],
      detailsUrl,
    };
  }
  if (plainTextFile) {
    return {
      status: 'plainTextReady',
      isRestricted: false,
      plainTextFile,
      ebookFormats,
      detailsUrl,
    };
  }
  if (ebookFormats.length > 0) {
    return {
      status: 'filesOnly',
      isRestricted: false,
      plainTextFile: null,
      ebookFormats,
      detailsUrl,
    };
  }
  return {
    status: 'unavailable',
    isRestricted: false,
    plainTextFile: null,
    ebookFormats: [],
    detailsUrl,
  };
};
