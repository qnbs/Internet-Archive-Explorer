import { useMutation } from '@tanstack/react-query';
import { searchArchive } from '@/services/archiveService';
import type { ArchiveItemSummary } from '@/types';
import { buildGameQuery, type GameFilters } from '@/utils/games';

/** Among the better known games there are fewer broken ones. */
const KNOWN_GAMES = 400;

const gameAt = async (query: string, position: number) => {
  const { response } = await searchArchive(query, position, ['-downloads'], undefined, 1);
  return { game: response.docs[0] as ArchiveItemSummary | undefined, total: response.numFound };
};

const randomPosition = (count: number) => 1 + Math.floor(Math.random() * count);

/**
 * Asks for the game at a random place instead of for a random order. The address then changes
 * with the place, so a cache cannot answer with the last game all the time.
 */
const pickGame = async (filters: GameFilters): Promise<ArchiveItemSummary | null> => {
  const query = buildGameQuery(filters);
  const first = await gameAt(query, randomPosition(KNOWN_GAMES));
  if (first.game || first.total === 0) return first.game ?? null;
  const second = await gameAt(query, randomPosition(Math.min(first.total, KNOWN_GAMES)));
  return second.game ?? null;
};

export const useRandomGame = () => useMutation({ mutationFn: pickGame });
