import type { ArchiveItemSummary } from '@/types';

const listOf = (value: unknown): string[] =>
  [value].flat().filter((entry): entry is string => typeof entry === 'string');

/**
 * The archive lists the names, titles and texts of all reviews of a find, in the same order. This
 * picks what one person wrote, or nothing if the lists do not fit together.
 */
export const pickReviewBy = (
  name: string,
  find: ArchiveItemSummary & { reviewer?: string | string[] },
): ArchiveItemSummary | null => {
  const names = listOf(find.reviewer);
  const place = names.findIndex((entry) => entry.toLowerCase() === name.toLowerCase());
  if (place === -1) return null;
  const own = (value: unknown) => {
    const entries = listOf(value);
    return entries.length === names.length ? entries[place] : undefined;
  };
  return {
    ...find,
    reviewtitle: own(find.reviewtitle),
    reviewbody: own(find.reviewbody),
    // There is only the date of the latest review.
    reviewdate: names.length === 1 ? find.reviewdate : undefined,
  };
};
