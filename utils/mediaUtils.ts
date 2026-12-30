import type { ArchiveFile } from '@/types';
import { inPlayingOrder, splitFilePath } from '@/utils/audioUtils';
import { isOpenFile } from '@/utils/bookAvailability';
import { archiveFileUrl } from '@/utils/itemFacts';
import { findSubtitles, type SubtitleFile } from '@/utils/subtitles';

/** The same film in another size. */
export interface FilmVersion {
  url: string;
  height: number;
  size?: string;
}

/** One film of a find, such as an episode. */
export interface FilmPart {
  /** The version that plays if nobody chose another one. */
  url: string;
  /** Its name on archive.org. */
  file: string;
  title: string;
  folder: string;
  seconds?: number;
  /** The largest one first. Empty if there is no choice. */
  versions: FilmVersion[];
  subtitles: SubtitleFile[];
}

const VIDEO_FORMAT_PRIORITY = ['h.264', '512kb mpeg4', 'mpeg4'] as const;
const VIDEO_EXTENSIONS = ['.mp4', '.webm'] as const;
/** The archive adds these to the versions that it makes of a film. */
const DERIVED = /(?:_\d+kb|\.ia)+$/i;
/** Uploaders add these. "Film_HD" can also be another film than "Film", so the length decides. */
const QUALITY =
  /(?:^|[\s._-]+[([]?|[([])(?:4k|uhd|fhd|hd|sd|hq|lq|edit|\d{2,3}k|\d{3,4}[pi]|\d{3,4}x\d{3,4})[)\]]?$/i;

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

const withoutDerived = (file: ArchiveFile): string => splitFilePath(file).stem.replace(DERIVED, '');

/** "Film" for "Film_720p_HD". */
const withoutQuality = (stem: string): string => {
  const shorter = stem.replace(QUALITY, '').replace(DERIVED, '');
  return shorter === stem ? stem : withoutQuality(shorter);
};

const inFolder = (file: ArchiveFile, stem: string): string => {
  const { directory } = splitFilePath(file);
  return directory ? `${directory}/${stem}` : stem;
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
const readableName = (file: ArchiveFile, stem: string): string => {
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
  const names = files.map((file) => readableName(file, withoutQuality(withoutDerived(file))));
  // "Film" and "Film HD" are two films here.
  const isClear = new Set(names).size === names.length;
  return withoutSharedStart(
    isClear ? names : files.map((file) => readableName(file, withoutDerived(file))),
  );
};

const downloadUrl = (file: ArchiveFile, itemIdentifier: string): string =>
  archiveFileUrl(itemIdentifier, file.name, 'download') ?? '';

/** One version for each height, the one that plays best. */
const versionsOf = (files: ArchiveFile[], itemIdentifier: string): FilmVersion[] => {
  const byHeight = new Map<number, FilmVersion>();
  for (const file of files) {
    const height = Number(file.height);
    if (!(height > 0) || byHeight.has(height)) continue;
    byHeight.set(height, { url: downloadUrl(file, itemIdentifier), height, size: file.size });
  }
  // Without the height of the first one, nobody could go back to it.
  const hasFirst = Number(files[0]?.height) > 0;
  const versions = [...byHeight.values()].sort((a, b) => b.height - a.height);
  return hasFirst && versions.length > 1 ? versions : [];
};

/**
 * Two encodings of one film differ by a few hundredths of a second. Without a length nothing
 * proves that it is the same film, and a part must not disappear.
 */
const isSameLength = (a: ArchiveFile, b: ArchiveFile): boolean => {
  const [first, second] = [secondsOf(a), secondsOf(b)];
  return first !== undefined && second !== undefined && Math.abs(first - second) <= 1;
};

const groupBy = <Value>(values: Value[], nameOf: (value: Value) => string): Value[][] => {
  const byName = new Map<string, Value[]>();
  for (const value of values) {
    const name = nameOf(value);
    byName.set(name, [...(byName.get(name) ?? []), value]);
  }
  return [...byName.values()];
};

/** Joins "Film" and "Film_HD" if they are equally long. */
const joinQualities = (films: ArchiveFile[][]): ArchiveFile[][] => {
  const joined: ArchiveFile[][] = [];
  for (const film of films) {
    const same = joined.find((own) => own.every((file) => isSameLength(file, film[0])));
    if (same) same.push(...film);
    else joined.push([...film]);
  }
  return joined;
};

/** The versions of each film, the one that plays best in browsers first. */
const groupByFilm = (files: ArchiveFile[]): ArchiveFile[][] => {
  const films = groupBy(files, (file) => inFolder(file, withoutDerived(file)));
  return groupBy(films, ([file]) => inFolder(file, withoutQuality(withoutDerived(file))))
    .flatMap(joinQualities)
    .map((own) => own.sort((a, b) => rankOf(a) - rankOf(b)));
};

/** Every film of a find in its order, and of each the version that plays best in browsers. */
export const findPlayableVideoFiles = (
  files: ArchiveFile[],
  itemIdentifier: string,
): FilmPart[] => {
  const groups = groupByFilm(files.filter((file) => isPlayable(file, itemIdentifier)));
  const versionsByBest = new Map(groups.map((own) => [own[0], own]));
  const all = inPlayingOrder([...versionsByBest.keys()]);
  const films = all.filter((file) => !isTrailer(file));
  const parts = films.length > 0 ? films : all;
  const titles = titlesOf(parts);
  const subtitles = findSubtitles(
    files,
    parts.map((file) =>
      (versionsByBest.get(file) ?? []).map((own) => inFolder(own, withoutDerived(own))),
    ),
  );
  return parts.map((file, index) => ({
    url: downloadUrl(file, itemIdentifier),
    file: file.name,
    title: titles[index],
    folder: splitFilePath(file).directory,
    seconds: secondsOf(file),
    versions: versionsOf(versionsByBest.get(file) ?? [], itemIdentifier),
    subtitles: subtitles[index],
  }));
};
