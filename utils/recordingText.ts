import type { ArchiveFile } from '@/types';
import { findPlayableAudioFiles, trackIdentityOf } from '@/utils/audioUtils';
import { foldLanguage } from '@/utils/itemLanguages';
import { findSubtitles, type SubtitleFile } from '@/utils/subtitles';

/** A line of a text, and when it begins, in seconds. */
export interface Cue {
  start: number;
  text: string;
}

const withoutEnding = ({ name }: Pick<ArchiveFile, 'name'>): string =>
  name.replace(/\.[^./]+$/, '');

/** All sizes and formats of one track have the same. */
const nameOf = (file: Pick<ArchiveFile, 'name'>): string =>
  trackIdentityOf(file).replace(/^\//, '').toLowerCase();

/** The texts of each track. Those that people wrote come first. */
export const findTrackTexts = (
  files: readonly ArchiveFile[],
  tracks: readonly Pick<ArchiveFile, 'name'>[],
): SubtitleFile[][] => {
  // The text is named after the original, and the player may have a smaller version of it. So the
  // name without a size counts as well, also if the find has no file that is called that.
  const versions = new Map<string, string[]>();
  for (const file of files) {
    const own = nameOf(file);
    versions.set(own, [...(versions.get(own) ?? [own]), withoutEnding(file)]);
  }
  return findSubtitles(
    files,
    tracks.map((track) => versions.get(nameOf(track)) ?? []),
  );
};

/** The texts that belong to one track. */
export const findRecordingTexts = (
  files: readonly ArchiveFile[],
  { identifier, fileName }: { identifier: string; fileName?: string },
): SubtitleFile[] => {
  const tracks = findPlayableAudioFiles([...files], identifier);
  // Without a name, only a find with one track leaves no doubt.
  const name = fileName ?? (tracks.length === 1 ? tracks[0].name : '');
  // A saved playlist can hold another version of the track than the one that is best today.
  const index = tracks.findIndex((track) => nameOf(track) === nameOf({ name }));
  return findTrackTexts(files, tracks)[index] ?? [];
};

const TIME = /(?:(\d+):)?(\d{1,2}):(\d{1,2})[.,](\d{1,3})/;

const secondsOf = (time: string): number => {
  const [, hours = '0', minutes, seconds, fraction] = TIME.exec(time) ?? [];
  return Number(hours) * 3600 + Number(minutes) * 60 + Number(`${seconds}.${fraction}`);
};

const SIGNS: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&nbsp;': ' ',
  '&lrm;': '',
  '&rlm;': '',
};

/** A "<" always begins a tag. Without its end, only the sign itself goes. */
const withoutTags = (text: string): string =>
  text
    .split('<')
    .map((part, index) => (index ? part.slice(part.indexOf('>') + 1) : part))
    .join('');

const plain = (text: string): string =>
  withoutTags(text)
    .replace(/&(?:amp|lt|gt|nbsp|lrm|rlm);/g, (sign) => SIGNS[sign])
    .replace(/\s+/g, ' ')
    .trim();

/** The lines of a WebVTT text in the order in which they are heard. */
export const cuesOf = (webVtt: string): Cue[] => {
  const cues: Cue[] = [];
  for (const block of webVtt.replace(/\r\n?/g, '\n').split(/\n[^\S\n]*\n/)) {
    const lines = block.split('\n');
    const at = lines.findIndex((line) => line.includes('-->'));
    if (at === -1) continue;
    const start = secondsOf(lines[at].split('-->')[0]);
    const text = plain(lines.slice(at + 1).join(' '));
    if (text && Number.isFinite(start)) cues.push({ start, text });
  }
  return cues.sort((a, b) => a.start - b.start);
};

/** Accents, capital letters and punctuation make no difference. "Don't" is one word. */
const fold = (text: string): string =>
  foldLanguage(text)
    .replace(/(\p{L})['’ʼ](?=\p{L})/gu, '$1')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/**
 * Prepares a text for searching. What that returns finds the lines in which a phrase begins, also if
 * it goes on in the next ones.
 */
export const searchIn = (cues: readonly Cue[]): ((phrase: string) => number[]) => {
  let whole = '';
  const starts = cues.map(({ text }) => {
    const start = whole.length;
    const line = fold(text);
    if (line) whole += `${line} `;
    return start;
  });
  return (phrase) => {
    const wanted = fold(phrase);
    const found: number[] = [];
    if (!wanted) return found;
    let line = 0;
    for (let at = whole.indexOf(wanted); at !== -1; at = whole.indexOf(wanted, at + 1)) {
      while (starts[line + 1] <= at) line += 1;
      if (found[found.length - 1] !== line) found.push(line);
    }
    return found;
  };
};

/** The line that is heard at a time, or the last one before it. -1 before the first. */
export const cueAt = (cues: readonly Cue[], seconds: number): number => {
  let [from, to] = [0, cues.length];
  while (from < to) {
    const middle = (from + to) >> 1;
    if (cues[middle].start <= seconds) from = middle + 1;
    else to = middle;
  }
  return from - 1;
};
