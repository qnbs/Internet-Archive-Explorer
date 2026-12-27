import type { ArchiveFile } from '@/types';
import { findPlayableAudioFile } from '@/utils/audioUtils';
import { archiveFileUrl } from '@/utils/itemFacts';

const VIDEO_FORMAT_PRIORITY = ['h.264', '512kb mpeg4', 'mpeg4'] as const;
const VIDEO_EXTENSIONS = ['.mp4', '.webm'] as const;

const matchesVideoFormat = (file: ArchiveFile, target: string): boolean => {
  const format = typeof file.format === 'string' ? file.format.trim().toLowerCase() : '';
  if (!format) return false;
  if (target === 'mpeg4') return format.endsWith(target);
  return format.includes(target);
};

const findVideoByFormat = (files: ArchiveFile[]): ArchiveFile | undefined => {
  for (const format of VIDEO_FORMAT_PRIORITY) {
    const match = files.find((file) => matchesVideoFormat(file, format));
    if (match) return match;
  }
  return undefined;
};

const findVideoByExtension = (files: ArchiveFile[]): ArchiveFile | undefined => {
  for (const extension of VIDEO_EXTENSIONS) {
    const match = files.find((file) => file.name.toLowerCase().endsWith(extension));
    if (match) return match;
  }
  return undefined;
};

const findPlayableVideoFile = (files: ArchiveFile[], itemIdentifier: string): string | null => {
  const validFiles = files.filter(
    (file) =>
      typeof file.name === 'string' &&
      Boolean(archiveFileUrl(itemIdentifier, file.name, 'download')),
  );
  const bestFile = findVideoByFormat(validFiles) ?? findVideoByExtension(validFiles);
  return bestFile ? (archiveFileUrl(itemIdentifier, bestFile.name, 'download') ?? null) : null;
};

/**
 * Finds the best-quality, web-compatible media URL from a list of files.
 */
export const findPlayableFile = (
  files: ArchiveFile[],
  itemIdentifier: string,
  mediaType: 'audio' | 'video',
): string | null =>
  mediaType === 'audio'
    ? findPlayableAudioFile(files, itemIdentifier)
    : findPlayableVideoFile(files, itemIdentifier);
