import { type FormEvent, useCallback, useRef, useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { AiError } from '@/services/ai/errors';
import { recommendGames } from '@/services/aiService';
import { searchArchive } from '@/services/archiveService';
import type { ArchiveItemSummary } from '@/types';
import { formatAiError } from '@/utils/aiErrorMessage';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
import { buildGameQuery } from '@/utils/games';
import { logger } from '@/utils/logger';

const GAME_LIST_QUERY = `${buildGameQuery({ system: 'dos' })} AND avg_rating:[4 TO 5]`;

const loadGames = async (identifiers: string[]): Promise<ArchiveItemSummary[]> => {
  const answers = await Promise.all(
    identifiers.map((id) => searchArchive(`identifier:${id}`, 1, [], undefined, 1)),
  );
  return answers.flatMap(({ response }) => response?.docs[0] ?? []);
};

/** The list of games comes from the archive, not from the AI. */
const explain = (error: unknown, t: (key: string) => string): string =>
  error instanceof AiError ? formatAiError(error, t) : formatArchiveError(error, t);

export function useGameFinder() {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<ArchiveItemSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const gameListCache = useRef<ArchiveItemSummary[]>([]);

  /** The list the model may choose from. Loaded with the first question, not with every visit. */
  const loadGameList = useCallback(async () => {
    if (gameListCache.current.length === 0) {
      const { response } = await searchArchive(
        GAME_LIST_QUERY,
        1,
        ['-downloads'],
        ['identifier', 'title'],
        150,
      );
      gameListCache.current = response.docs;
    }
    return gameListCache.current;
  }, []);

  const findGames = useCallback(
    async (e?: FormEvent) => {
      e?.preventDefault();
      if (!query.trim() || isLoading) return;

      setIsLoading(true);
      setError(null);
      setSuggestions([]);

      try {
        const identifiers = await recommendGames(query, await loadGameList());

        if (identifiers.length === 0) setError(t('recRoom:gameFinder.error'));
        else setSuggestions(await loadGames(identifiers));
      } catch (err) {
        logger.error(err);
        setError(explain(err, t));
      } finally {
        setIsLoading(false);
      }
    },
    [query, isLoading, loadGameList, t],
  );

  return {
    query,
    setQuery,
    suggestions,
    isLoading,
    error,
    findGames,
  };
}
