import type { ArchiveFile, ArchiveMetadata, BookSourceAssessment } from '@/types';

const PLAIN_TEXT_FORMATS = new Set(['djvutxt', 'text', 'plain text']);

const isPlainTextFile = (file: ArchiveFile): boolean => {
  const format = (file.format ?? '').toLowerCase();
  if (PLAIN_TEXT_FORMATS.has(format)) return true;
  const name = file.name.toLowerCase();
  return name.endsWith('_djvu.txt') || name.endsWith('.txt');
};

const pickPlainTextFile = (files: readonly ArchiveFile[]): string | null => {
  const djvuTxt = files.find((f) => f.name.toLowerCase().endsWith('_djvu.txt'));
  if (djvuTxt) return djvuTxt.name;
  const plain = files.find(isPlainTextFile);
  return plain ? plain.name : null;
};

const collectEbookFormats = (files: readonly ArchiveFile[]): string[] => {
  const found = new Set<string>();
  for (const file of files) {
    const format = (file.format ?? '').toLowerCase();
    const name = file.name.toLowerCase();
    if (format.includes('pdf') || name.endsWith('.pdf')) found.add('PDF');
    if (format.includes('epub') || name.endsWith('.epub')) found.add('EPUB');
    if (format.includes('daisy')) found.add('DAISY');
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
): BookSourceAssessment => {
  const detailsUrl = `https://archive.org/details/${encodeURIComponent(identifier)}`;

  if (!metadata) {
    return {
      status: 'unknown',
      isRestricted: false,
      plainTextFile: null,
      ebookFormats: [],
      detailsUrl,
    };
  }

  const isRestricted = metadata.metadata['access-restricted-item'] === 'true';
  const files = metadata.files ?? [];
  const plainTextFile = pickPlainTextFile(files);
  const ebookFormats = collectEbookFormats(files);

  if (isRestricted) {
    return { status: 'restricted', isRestricted: true, plainTextFile, ebookFormats, detailsUrl };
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
