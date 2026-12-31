import type { ArchiveFile, PlayableAudioFile } from '@/types';
import { isOpenFile } from '@/utils/bookAvailability';
import { archiveFileUrl } from '@/utils/itemFacts';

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
const BITRATE_SUFFIX_RE = /[_-]?(?:64|96|128|160|192|256|320)k(?:bps|b)?$/i;

const normalizeFormat = (file: ArchiveFile): string =>
  typeof file.format === 'string' ? file.format.trim().toLowerCase() : '';

const parseTrackNumber = (file: ArchiveFile): number => {
  if (file.track === undefined || file.track === null) return Number.POSITIVE_INFINITY;
  const match = /^\s*(\d+)/.exec(String(file.track));
  return match ? Number(match[1]) : Number.POSITIVE_INFINITY;
};

export const splitFilePath = (file: Pick<ArchiveFile, 'name'>) => {
  const slashIndex = file.name.lastIndexOf('/');
  const directory = slashIndex === -1 ? '' : file.name.slice(0, slashIndex);
  const baseName = file.name.slice(slashIndex + 1);
  const dotIndex = baseName.lastIndexOf('.');
  const extension = dotIndex <= 0 ? '' : baseName.slice(dotIndex).toLowerCase();
  const rawStem = dotIndex <= 0 ? baseName : baseName.slice(0, dotIndex);
  const stem = rawStem.replace(BITRATE_SUFFIX_RE, '').trim();
  return { directory, extension, stem };
};

const matchesAudioFormat = (file: ArchiveFile, target: (typeof AUDIO_FORMAT_PRIORITY)[number]) => {
  const format = normalizeFormat(file);
  if (!format) return false;
  if (target === 'mp3' || target === 'mpeg4') return format.endsWith(target);
  return format.includes(target);
};

const getAudioRank = (file: ArchiveFile): number => {
  for (let i = 0; i < AUDIO_FORMAT_PRIORITY.length; i += 1) {
    if (matchesAudioFormat(file, AUDIO_FORMAT_PRIORITY[i])) return i;
  }
  const { extension } = splitFilePath(file);
  const extIndex = AUDIO_EXTENSIONS.indexOf(extension as (typeof AUDIO_EXTENSIONS)[number]);
  return extIndex !== -1 ? AUDIO_FORMAT_PRIORITY.length + extIndex : Number.POSITIVE_INFINITY;
};

/** All sizes and formats of one track have the same. */
export const trackIdentityOf = (file: Pick<ArchiveFile, 'name'>): string => {
  const { directory, stem } = splitFilePath(file);
  return `${directory}/${stem}`;
};

/**
 * Whether there is a text with times for this track, or for the only one. Its name begins like that
 * of the track, and "part10" is another one than "part1".
 */
export const hasTextsFor = (files: readonly ArchiveFile[], fileName?: string): boolean => {
  const texts = files.filter((file) => /\.(vtt|srt)$/i.test(file.name) && isOpenFile(file));
  if (!fileName) return texts.length > 0;
  const track = trackIdentityOf({ name: fileName }).toLowerCase();
  return texts.some(({ name }) => {
    const text = trackIdentityOf({ name }).toLowerCase();
    return text.startsWith(track) && !/[\p{L}\p{N}]/u.test(text.charAt(track.length));
  });
};

const compareCandidateQuality = (a: ArchiveFile, b: ArchiveFile): number => {
  const rankDiff = getAudioRank(a) - getAudioRank(b);
  if (rankDiff !== 0) return rankDiff;
  const formatDiff = normalizeFormat(a).localeCompare(normalizeFormat(b));
  if (formatDiff !== 0) return formatDiff;
  const nameDiff = a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  if (nameDiff !== 0) return nameDiff;
  if (a.name === b.name) return 0;
  return a.name < b.name ? -1 : 1;
};

/** By folder, track and name, so that 10 comes after 9. */
export const inPlayingOrder = (files: ArchiveFile[]): ArchiveFile[] =>
  [...files].sort((a, b) => {
    const dirDiff = splitFilePath(a).directory.localeCompare(
      splitFilePath(b).directory,
      undefined,
      {
        numeric: true,
        sensitivity: 'base',
      },
    );
    if (dirDiff !== 0) return dirDiff;

    const aTrack = parseTrackNumber(a);
    const bTrack = parseTrackNumber(b);
    if (aTrack !== bTrack) return aTrack - bTrack;

    return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  });

const toPlayableAudioFile = (
  file: ArchiveFile,
  itemIdentifier: string,
): PlayableAudioFile | null => {
  const url = archiveFileUrl(itemIdentifier, file.name, 'download');
  if (!url) return null;
  const title = typeof file.title === 'string' && file.title.trim() ? file.title.trim() : undefined;
  const duration = file.length !== undefined ? String(file.length) : undefined;
  return { url, name: file.name, title, duration };
};

/**
 * Finds all web-compatible audio tracks for an item in playback order,
 * picking the best deterministic web format per unique track so multi-format
 * albums are neither duplicated nor missing tracks available only at lower tiers.
 */
export const findPlayableAudioFiles = (
  files: ArchiveFile[],
  itemIdentifier: string,
): PlayableAudioFile[] => {
  const bestByTrack = new Map<string, ArchiveFile>();

  for (const file of files) {
    if (typeof file.name !== 'string') continue;
    if (!Number.isFinite(getAudioRank(file))) continue;
    if (!archiveFileUrl(itemIdentifier, file.name, 'download')) continue;

    const key = trackIdentityOf(file);
    const existing = bestByTrack.get(key);
    if (!existing || compareCandidateQuality(file, existing) < 0) {
      bestByTrack.set(key, file);
    }
  }

  return inPlayingOrder([...bestByTrack.values()])
    .map((file) => toPlayableAudioFile(file, itemIdentifier))
    .filter((track): track is PlayableAudioFile => track !== null);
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
