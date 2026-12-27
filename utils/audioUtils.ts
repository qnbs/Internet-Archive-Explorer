import type { ArchiveFile } from '@/types';
import { archiveFileUrl } from '@/utils/itemFacts';

export interface PlayableAudioFile {
  url: string;
  name: string;
  title?: string;
  duration?: string;
}

const AUDIO_FORMAT_PRIORITY = [
  'vbr mp3',
  '320kbps mp3',
  '256kbps mp3',
  '192kbps mp3',
  '128kbps mp3',
  '64kbps mp3',
  'mp3',
  'mpeg4',
  'ogg vorbis',
  'flac',
] as const;
const AUDIO_EXTENSIONS = ['.mp3', '.m4a', '.ogg', '.flac', '.wav'] as const;

const normalizeFormat = (file: ArchiveFile): string =>
  typeof file.format === 'string' ? file.format.trim().toLowerCase() : '';

const parseTrackNumber = (track?: string | number): number => {
  if (track === undefined || track === null) return Number.POSITIVE_INFINITY;
  const match = /^\s*(\d+)/.exec(String(track));
  return match ? Number(match[1]) : Number.POSITIVE_INFINITY;
};

const getDirectoryPrefix = (name: string): string => {
  const slashIndex = name.lastIndexOf('/');
  return slashIndex === -1 ? '' : name.slice(0, slashIndex);
};

const getExtension = (name: string): string => {
  const dotIndex = name.lastIndexOf('.');
  return dotIndex === -1 ? '' : name.slice(dotIndex).toLowerCase();
};

const matchesAudioFormat = (file: ArchiveFile, target: string): boolean => {
  const format = normalizeFormat(file);
  if (!format) return false;
  if (target === 'mp3' || target === 'mpeg4') return format.endsWith(target);
  return format.includes(target);
};

const toPlayableAudioFile = (
  file: ArchiveFile,
  itemIdentifier: string,
): PlayableAudioFile | null => {
  if (typeof file.name !== 'string') return null;
  const url = archiveFileUrl(itemIdentifier, file.name, 'download');
  if (!url) return null;
  const title = typeof file.title === 'string' && file.title.trim() ? file.title.trim() : undefined;
  const duration = file.length !== undefined ? String(file.length) : undefined;
  return { url, name: file.name, title, duration };
};

const sortAudioFiles = (files: ArchiveFile[]): ArchiveFile[] =>
  [...files].sort((a, b) => {
    const dirDiff = getDirectoryPrefix(a.name).localeCompare(
      getDirectoryPrefix(b.name),
      undefined,
      {
        numeric: true,
        sensitivity: 'base',
      },
    );
    if (dirDiff !== 0) return dirDiff;

    const aTrack = parseTrackNumber(a.track);
    const bTrack = parseTrackNumber(b.track);
    if (aTrack !== bTrack) return aTrack - bTrack;

    return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  });

const findGroupByFormat = (files: ArchiveFile[]): ArchiveFile[] => {
  for (const target of AUDIO_FORMAT_PRIORITY) {
    const matching = files.filter((file) => matchesAudioFormat(file, target));
    if (matching.length === 0) continue;
    if (target !== 'mp3' && target !== 'mpeg4') return matching;
    const primaryFormat = normalizeFormat(matching[0]);
    return matching.filter((file) => normalizeFormat(file) === primaryFormat);
  }
  return [];
};

const findGroupByExtension = (files: ArchiveFile[]): ArchiveFile[] => {
  for (const extension of AUDIO_EXTENSIONS) {
    const matching = files.filter((file) => file.name.toLowerCase().endsWith(extension));
    if (matching.length > 0) return matching;
  }
  return [];
};

const mergeUnlabeledSameExtension = (
  primary: ArchiveFile[],
  validFiles: ArchiveFile[],
): ArchiveFile[] => {
  const extensions = new Set(primary.map((file) => getExtension(file.name)).filter(Boolean));
  if (extensions.size === 0) return primary;
  const existingNames = new Set(primary.map((file) => file.name));
  const extras = validFiles.filter(
    (file) =>
      !existingNames.has(file.name) &&
      !normalizeFormat(file) &&
      extensions.has(getExtension(file.name)),
  );
  return extras.length > 0 ? [...primary, ...extras] : primary;
};

const selectPriorityGroup = (files: ArchiveFile[], itemIdentifier: string): ArchiveFile[] => {
  const validFiles = files.filter(
    (file) =>
      typeof file.name === 'string' &&
      Boolean(archiveFileUrl(itemIdentifier, file.name, 'download')),
  );
  const byFormat = findGroupByFormat(validFiles);
  if (byFormat.length > 0) return mergeUnlabeledSameExtension(byFormat, validFiles);
  return findGroupByExtension(validFiles);
};

/**
 * Finds all web-compatible audio tracks for an item in playback order,
 * preferring one consistent format tier so multi-format albums are not duplicated.
 */
export const findPlayableAudioFiles = (
  files: ArchiveFile[],
  itemIdentifier: string,
): PlayableAudioFile[] => {
  const grouped = selectPriorityGroup(files, itemIdentifier);
  const seenUrls = new Set<string>();
  const ordered: PlayableAudioFile[] = [];

  for (const file of sortAudioFiles(grouped)) {
    const playable = toPlayableAudioFile(file, itemIdentifier);
    if (playable && !seenUrls.has(playable.url)) {
      seenUrls.add(playable.url);
      ordered.push(playable);
    }
  }

  return ordered;
};

/**
 * Finds the first best-quality, web-compatible audio URL from a list of files.
 */
export const findPlayableAudioFile = (
  files: ArchiveFile[],
  itemIdentifier: string,
): string | null => findPlayableAudioFiles(files, itemIdentifier)[0]?.url ?? null;

export const formatTime = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '00:00';
  }
  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};
