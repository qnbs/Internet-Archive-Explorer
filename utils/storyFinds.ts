import type { ArchiveItemSummary } from '@/types';
import { toList } from '@/utils/itemFacts';

/** More would leave little room for a short story. */
export const MOST_STORY_FINDS = 3;

/** What a story keeps of a find, also if it leaves the library later. */
export type StoryFind = Pick<
  ArchiveItemSummary,
  'identifier' | 'title' | 'creator' | 'year' | 'mediatype' | 'publicdate'
>;

export const toStoryFind = ({
  identifier,
  title,
  creator,
  year,
  mediatype,
  publicdate,
}: ArchiveItemSummary): StoryFind => ({
  identifier,
  title,
  creator,
  year,
  mediatype,
  publicdate,
});

const MOST_LETTERS = 300;
const short = (text: string) => text.replace(/\s+/g, ' ').trim().slice(0, MOST_LETTERS);

const describe = ({ title, creator, year, mediatype }: StoryFind) =>
  [
    `"${short(title)}"`,
    ...(toList(creator).length > 0 ? [`by ${short(toList(creator).join(', '))}`] : []),
    `(${[mediatype, year].filter(Boolean).join(', ')})`,
  ].join(' ');

/** The idea, and what is known about the finds: title, creator, kind and year, nothing else. */
export const storyPrompt = (idea: string, finds: readonly StoryFind[]): string =>
  finds.length === 0
    ? idea
    : `${idea}\n\nFINDS FROM AN ARCHIVE:\n${finds.map((find) => `- ${describe(find)}`).join('\n')}`;
