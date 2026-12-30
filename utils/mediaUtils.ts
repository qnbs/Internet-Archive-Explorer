import type { ArchiveFile } from '@/types';
import { inPlayingOrder, splitFilePath } from '@/utils/audioUtils';
import { isOpenFile } from '@/utils/bookAvailability';
import { archiveFileUrl } from '@/utils/itemFacts';

/** One film of a find, such as an episode. */
export interface FilmPart {
  url: string;
  title: string;
  folder: string;
  seconds?: number;
}

const VIDEO_FORMAT_PRIORITY = ['h.264', '512kb mpeg4', 'mpeg4'] as const;
const VIDEO_EXTENSIONS = ['.mp4', '.webm'] as const;
/** The archive and Prelinger add these to other versions of the same film. */
const VERSION_SUFFIX = /(?:_edit|_\d+kb?|\.ia)+$/i;

const matchesVideoFormat = (file: ArchiveFile, target: string): boolean => {
  const format = typeof file.format === 'string' ? file.format.trim().toLowerCase() : '';
  if (!format) return false;
  if (target === 'mpeg4') return format.endsWith(target);
  return format.includes(target);
};

/** The lower, the better. Infinite if browsers do not play it. */
const rankOf = (file: ArchiveFile): number => {
  const byFormat = VIDEO_FORMAT_PRIORITY.findIndex((format) => matchesVideoFormat(file, format));
  if (byFormat !== -1) return byFormat;
  const byExtension = VIDEO_EXTENSIONS.findIndex((end) => file.name.toLowerCase().endsWith(end));
  return byExtension === -1 ? Number.POSITIVE_INFINITY : VIDEO_FORMAT_PRIORITY.length + byExtension;
};

const partNameOf = (file: ArchiveFile): string => {
  const { directory, stem } = splitFilePath(file);
  return `${directory}/${stem.replace(VERSION_SUFFIX, '')}`;
};

/** "1629.04" or "27:09". */
const secondsOf = ({ length }: ArchiveFile): number | undefined => {
  const seconds = String(length ?? '')
    .split(':')
    .reduce((total, part) => total * 60 + Number(part), 0);
  return seconds > 0 ? seconds : undefined;
};

const LONGEST_TRAILER = 5 * 60;

/** Only if it is short as well: an episode can be called "Trailer Park". */
const isTrailer = (file: ArchiveFile): boolean =>
  /(?:^|[\s._-])(?:sample|trailer)(?:$|[\s._-])/i.test(splitFilePath(file).stem) &&
  (secondsOf(file) ?? Number.POSITIVE_INFINITY) < LONGEST_TRAILER;

const isPlayable = (file: ArchiveFile, itemIdentifier: string): boolean =>
  typeof file.name === 'string' &&
  isOpenFile(file) &&
  Number.isFinite(rankOf(file)) &&
  Boolean(archiveFileUrl(itemIdentifier, file.name, 'download'));

/** "Get_Smart_01" and "Ken.Burns.The.Civil.War" are written for computers. */
const readableName = (file: ArchiveFile): string => {
  const stem = splitFilePath(file).stem.replace(VERSION_SUFFIX, '');
  return (/\s/.test(stem) ? stem : stem.replace(/[_.]+/g, ' ')).trim() || file.name;
};

/** Every episode begins with the name of the series, which already stands above. */
const withoutSharedStart = (names: string[]): string[] => {
  const words = names.map((name) => name.split(/\s+/));
  let shared = 0;
  while (words.every((own) => own[shared] !== undefined && own[shared] === words[0][shared])) {
    shared += 1;
  }
  const rests = words.map((own) =>
    own
      .slice(shared)
      .join(' ')
      .replace(/^[-–—:]+\s*/, ''),
  );
  // A bare number says too little.
  return rests.every((rest) => /\p{L}{2}/u.test(rest)) ? rests : names;
};

const titlesOf = (files: ArchiveFile[]): string[] => {
  const given = files.map(({ title }) => (typeof title === 'string' ? title.trim() : ''));
  // Some finds give the title of the series to every file.
  if (given.every(Boolean) && new Set(given).size === given.length) return given;
  return withoutSharedStart(files.map(readableName));
};

/** Every film of a find in its order, and of each the version that plays best in browsers. */
export const findPlayableVideoFiles = (
  files: ArchiveFile[],
  itemIdentifier: string,
): FilmPart[] => {
  const bestByPart = new Map<string, ArchiveFile>();
  for (const file of files) {
    if (!isPlayable(file, itemIdentifier)) continue;
    const name = partNameOf(file);
    const best = bestByPart.get(name);
    if (!best || rankOf(file) < rankOf(best)) bestByPart.set(name, file);
  }
  const all = inPlayingOrder([...bestByPart.values()]);
  const films = all.filter((file) => !isTrailer(file));
  const parts = films.length > 0 ? films : all;
  const titles = titlesOf(parts);
  return parts.map((file, index) => ({
    url: archiveFileUrl(itemIdentifier, file.name, 'download') ?? '',
    title: titles[index],
    folder: splitFilePath(file).directory,
    seconds: secondsOf(file),
  }));
};
