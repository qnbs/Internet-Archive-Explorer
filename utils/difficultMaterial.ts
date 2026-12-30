import type { ArchiveItemSummary } from '@/types';
import { toList } from '@/utils/itemFacts';

/**
 * Why a find comes with a note. The archive says it itself, by who made the find or by its key
 * words. Films against racism carry the same key word as racist ones, so the notes only say what
 * holds for both.
 */
export type Difficulty = 'wartime' | 'propaganda' | 'racism';

/** Whole words, in small letters and without signs. The archive is asked for the same ones. */
const WAR_OFFICES = [
  'office of war information',
  'war information office',
  'war relocation authority',
];
const PARTY = ['nsdap', 'reichspropagandaleitung', 'reichspropagandaministerium'];
const PROPAGANDA = ['propaganda', 'kriegspropaganda'];
const RACISM = [
  'racism',
  'racist',
  'blackface',
  'minstrel show',
  'minstrel shows',
  'ku klux klan',
  'antisemitism',
  'anti semitism',
];
const JAPANESE_AMERICANS = 'japanese americans';
const INTERNED = ['internment', 'incarceration'];

type Known = Pick<ArchiveItemSummary, 'creator' | 'subject'>;

const wordsOf = (text: string) => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
const names = (texts: string[], words: readonly string[]) =>
  texts.some((text) => words.some((word) => text.includes(` ${word} `)));

export const difficultiesOf = ({ creator, subject }: Known): Difficulty[] => {
  const makers = toList(creator).map(wordsOf);
  const topics = toList(subject)
    .flatMap((topic) => topic.split(';'))
    .map(wordsOf);
  const aboutThem = topics.filter((topic) => names([topic], [JAPANESE_AMERICANS]));
  const holds: Record<Difficulty, boolean> = {
    wartime: names(makers, WAR_OFFICES),
    propaganda: names(makers, PARTY) || names(topics, PROPAGANDA),
    racism: names(topics, RACISM) || names(aboutThem, INTERNED),
  };
  return (Object.keys(holds) as Difficulty[]).filter((key) => holds[key]);
};

const anyOf = (words: readonly string[]) => words.map((word) => `"${word}"`).join(' OR ');

/** Something "of the day" stands there without a word about it. Such finds need one. */
export const NOTHING_DIFFICULT = `NOT (creator:(${anyOf([...WAR_OFFICES, ...PARTY])}) OR title:nsdap OR subject:(${anyOf([...PROPAGANDA, ...RACISM])}) OR (subject:"${JAPANESE_AMERICANS}" AND subject:(${anyOf(INTERNED)})))`;
