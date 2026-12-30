import type { ArchiveItemSummary } from '@/types';
import { splitTopics } from '@/utils/interests';
import { toList } from '@/utils/itemFacts';

/**
 * Why a find comes with a note. The archive says it itself, by who made the find or by its key
 * words. Films against racism carry the same key word as racist ones, so the notes only say what
 * holds for both.
 */
export type Difficulty = 'wartime' | 'propaganda' | 'racism';

const WAR_OFFICES = [
  'Office of War Information',
  'War Information Office',
  'War Relocation Authority',
] as const;
const PARTY = /nsdap|reichspropaganda/i;
const PROPAGANDA = /propaganda/i;
const RACISM =
  /^racis[mt]\b|blackface|minstrel show|ku klux klan|anti-?semiti|japanese americans.*(?:internment|incarceration)/i;

type Known = Pick<ArchiveItemSummary, 'creator' | 'subject'>;

export const difficultiesOf = ({ creator, subject }: Known): Difficulty[] => {
  const makers = toList(creator);
  const topics = splitTopics(toList(subject)).map((topic) => topic.trim());
  const isBy = (name: string) =>
    makers.some((maker) => maker.toLowerCase().includes(name.toLowerCase()));
  const holds: Record<Difficulty, boolean> = {
    wartime: WAR_OFFICES.some(isBy),
    propaganda:
      makers.some((maker) => PARTY.test(maker)) || topics.some((topic) => PROPAGANDA.test(topic)),
    racism: topics.some((topic) => RACISM.test(topic)),
  };
  return (Object.keys(holds) as Difficulty[]).filter((key) => holds[key]);
};

const anyOf = (names: readonly string[]) => names.map((name) => `"${name}"`).join(' OR ');

/** Something "of the day" stands there without a word about it. Such finds need one. */
export const NOTHING_DIFFICULT = `NOT (creator:(${anyOf([...WAR_OFFICES, 'NSDAP'])}) OR title:NSDAP OR subject:(${anyOf(
  [
    'propaganda',
    'racism',
    'racist',
    'blackface',
    'minstrel show',
    'minstrel shows',
    'ku klux klan',
    'antisemitism',
    'anti-semitism',
    'internment',
  ],
)}))`;
