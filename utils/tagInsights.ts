import type { LibraryItem } from '@/types';
import { foldLanguage } from '@/utils/itemLanguages';

export interface TagInsight {
  tag: string;
  count: number;
  /** Tags that often stand beside it, the most frequent first. */
  partners: string[];
}

const PARTNERS = 3;
/** Once is a coincidence. */
const OFTEN = 2;

const add = (counts: Map<string, number>, tag: string) =>
  counts.set(tag, (counts.get(tag) ?? 0) + 1);

const mostFrequent = (counts: Map<string, number>): [string, number][] =>
  [...counts].sort(
    ([first, count], [second, other]) => other - count || first.localeCompare(second),
  );

/** How often each tag is used, the most frequent first. */
export const countTags = (items: readonly LibraryItem[]): Map<string, number> => {
  const counts = new Map<string, number>();
  for (const { tags } of items) for (const tag of new Set(tags)) add(counts, tag);
  return new Map(mostFrequent(counts));
};

/** All tags with what usually goes with them. */
export const tagInsights = (items: readonly LibraryItem[]): TagInsight[] => {
  const beside = new Map<string, Map<string, number>>();
  for (const { tags } of items) {
    const unique = [...new Set(tags)];
    for (const tag of unique) {
      const partners = beside.get(tag) ?? new Map<string, number>();
      for (const other of unique) if (other !== tag) add(partners, other);
      beside.set(tag, partners);
    }
  }
  return [...countTags(items)].map(([tag, count]) => ({
    tag,
    count,
    partners: mostFrequent(beside.get(tag) ?? new Map())
      .filter(([, times]) => times >= OFTEN)
      .slice(0, PARTNERS)
      .map(([partner]) => partner),
  }));
};

/** Without capitals, accents, spaces and signs, so that "Sci-Fi" and "sci fi" are the same. */
const bare = (tag: string): string => foldLanguage(tag).replace(/[^\p{L}\p{N}]/gu, '');

/** Tags that only differ in how they are written, in groups with the most frequent first. */
export const sameTags = (tags: readonly string[]): string[][] => {
  const groups = new Map<string, string[]>();
  for (const tag of tags) {
    // A tag of signs only, such as "C++" and "C#", must not end up beside another one.
    const key = bare(tag).length > 1 ? bare(tag) : tag;
    groups.set(key, [...(groups.get(key) ?? []), tag]);
  }
  return [...groups.values()].filter((group) => group.length > 1);
};
