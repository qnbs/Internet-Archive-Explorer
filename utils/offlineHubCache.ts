import { hubTrendingCache } from '@/services/cacheService';
import type { ArchiveItemSummary } from '@/types';

/** The lists under the earlier names hold collections and raw data. They are not read again. */
const POPULAR_KEY = 'popular-finds-v1';

export interface CachedHubItems {
  savedAt: number;
  items: ArchiveItemSummary[];
}

export const persistPopularFinds = (items: ArchiveItemSummary[]): Promise<void> =>
  hubTrendingCache.set(POPULAR_KEY, { savedAt: Date.now(), items });

export const loadPopularFinds = async (): Promise<CachedHubItems | null> => {
  const stored = await hubTrendingCache.get(POPULAR_KEY);
  return stored?.items?.length ? stored : null;
};
