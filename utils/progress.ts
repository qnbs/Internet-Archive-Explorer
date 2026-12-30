import { MAX_PROGRESS_ENTRIES, type Progress } from '@/types/progress';

/** Whoever only looks in for a moment has not started yet. */
const SECONDS_BEFORE_IT_COUNTS = 10;
/** Goes back a little, so that one finds the way in again. */
const OVERLAP_SECONDS = 5;
const SECONDS_OF_SOMETHING_LONG = 600;

export type MediaFile = Pick<Progress, 'identifier' | 'file'>;

const isSame = (a: MediaFile, b: MediaFile): boolean =>
  a.identifier === b.identifier && a.file === b.file;

export const findProgress = (list: readonly Progress[], file: MediaFile): Progress | undefined =>
  list.find((entry) => isSame(entry, file));

/** Only the credits are left. Of something short, the last tenth. */
export const isNearEnd = (position: number, length: number): boolean =>
  length - position < Math.min(30, length / 10);

/** Heard or seen to the end, and not begun again since then. */
export const isDone = ({ isFinished, position, length }: Progress): boolean =>
  isFinished && (position >= length || isNearEnd(position, length));

/** The last one used comes first, and the oldest ones go. */
export const withProgress = (list: readonly Progress[], next: Progress): readonly Progress[] => {
  const before = findProgress(list, next);
  const isShortLook = !next.isFinished && next.position < SECONDS_BEFORE_IT_COUNTS;
  const isUnderWay = before !== undefined && !isDone(before);
  if (isShortLook && !isUnderWay) return list;
  const others = list.filter((entry) => !isSame(entry, next));
  // Whoever begins it again has still seen it.
  const kept = { ...next, isFinished: next.isFinished || before?.isFinished === true };
  return [kept, ...others].slice(0, MAX_PROGRESS_ENTRIES);
};

/**
 * Where to go on, in seconds. Whoever skips to a song wants to hear it from its beginning, but not
 * a chapter of a book.
 */
export const startOf = (progress: Progress | undefined, isSkipped = false): number => {
  if (!progress || isDone(progress)) return 0;
  if (isSkipped && progress.length < SECONDS_OF_SOMETHING_LONG) return 0;
  return Math.max(0, progress.position - OVERLAP_SECONDS);
};

/** For a player that has not loaded the file yet. */
export const timeToShow = (list: readonly Progress[], file: MediaFile, isSkipped: boolean) => {
  const progress = findProgress(list, file);
  return { currentTime: startOf(progress, isSkipped), duration: progress?.length ?? 0 };
};

/**
 * Which file of a find to go on with: the last one used. If that was finished, the first one behind
 * it that was not, or simply the next one. Undefined if nothing was begun, or if the last file was
 * finished.
 */
export const fileToGoOn = (
  list: readonly Progress[],
  identifier: string,
  files: readonly string[],
): string | undefined => {
  const last = list.find((entry) => entry.identifier === identifier && files.includes(entry.file));
  if (!last || !isDone(last)) return last?.file;
  const rest = files.slice(files.indexOf(last.file) + 1);
  const isNew = (file: string) => {
    const progress = findProgress(list, { identifier, file });
    return !progress || !isDone(progress);
  };
  return rest.find(isNew) ?? rest[0];
};
