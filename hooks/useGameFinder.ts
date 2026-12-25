import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { recommendGames } from '@/services/aiService';
import { searchArchive } from '@/services/archiveService';
import type { ArchiveItemSummary } from '@/types';
import { formatAiError } from '@/utils/aiErrorMessage';
import { logger } from '@/utils/logger';

const GAME_LIST_QUERY = 'collection:softwarelibrary_msdos_games AND avg_rating:[4 TO 5]';

export function useGameFinder() {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<ArchiveItemSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const gameListCache = useRef<ArchiveItemSummary[]>([]);

  useEffect(() => {
    const fetchGameList = async () => {
      try {
        const data = await searchArchive(
          GAME_LIST_QUERY,
          1,
          ['-downloads'],
          ['identifier', 'title'],
          150,
        );
        gameListCache.current = data.response?.docs ?? [];
      } catch (e) {
        logger.error('Failed to fetch game list for AI context', e);
      }
    };
    void fetchGameList();
  }, []);

  const findGames = useCallback(
    async (e?: FormEvent) => {
      e?.preventDefault();
      if (!query.trim() || isLoading || gameListCache.current.length === 0) return;

      setIsLoading(true);
      setError(null);
      setSuggestions([]);

      try {
        const identifiers = await recommendGames(query, gameListCache.current);

        if (identifiers.length > 0) {
          const searchResults = await Promise.all(
            identifiers.map((id) => searchArchive(`identifier:${id}`, 1, [], undefined, 1)),
          );
          const games = searchResults
            .map((res) => res.response?.docs[0])
            .filter((doc): doc is ArchiveItemSummary => Boolean(doc));
          setSuggestions(games);
        } else {
          setError(t('recRoom:gameFinder.error'));
        }
      } catch (err) {
        logger.error(err);
        setError(formatAiError(err, t));
      } finally {
        setIsLoading(false);
      }
    },
    [query, isLoading, t],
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
