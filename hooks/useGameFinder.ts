import { type FormEvent, useRef, useState } from 'react';
import { useAiOperation } from '@/hooks/useAiOperation';
import { useLanguage } from '@/hooks/useLanguage';
import { AiError } from '@/services/ai/errors';
import { recommendGames } from '@/services/aiService';
import { searchArchive } from '@/services/archiveService';
import type { ArchiveItemSummary } from '@/types';
import { formatAiError } from '@/utils/aiErrorMessage';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
import { buildGameQuery, gamesByIdentifier } from '@/utils/games';

const GAME_LIST_QUERY = `${buildGameQuery({ system: 'dos' })} AND avg_rating:[4 TO 5]`;

/** The list the model may choose from. */
const loadGameList = async (signal: AbortSignal): Promise<ArchiveItemSummary[]> => {
  const fields = ['identifier', 'title'];
  const { response } = await searchArchive(GAME_LIST_QUERY, 1, ['-downloads'], fields, 150, {
    signal,
  });
  return response.docs;
};

/** The chosen games in the order the model gave them. */
const loadGames = async (
  identifiers: string[],
  signal: AbortSignal,
): Promise<ArchiveItemSummary[]> => {
  if (identifiers.length === 0) return [];
  const query = gamesByIdentifier(identifiers);
  const { response } = await searchArchive(query, 1, [], undefined, identifiers.length, { signal });
  return identifiers.flatMap(
    (identifier) => response.docs.find((game) => game.identifier === identifier) ?? [],
  );
};

/** The list of games comes from the archive, not from the AI. */
const explain = (error: unknown, t: (key: string) => string): string =>
  error instanceof AiError ? formatAiError(error, t) : formatArchiveError(error, t);

export function useGameFinder() {
  const { t } = useLanguage();
  const { run, pending: isLoading, failure, cancel } = useAiOperation();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<ArchiveItemSummary[] | null>(null);
  /** Loaded with the first question, not with every visit. */
  const gameList = useRef<ArchiveItemSummary[]>([]);
  /** An answer whose games are not here yet. Nobody should pay twice because the archive failed. */
  const answer = useRef<{ wish: string; identifiers: string[] } | null>(null);

  const chooseGames = async (wish: string, signal: AbortSignal) => {
    if (answer.current?.wish === wish) return answer.current.identifiers;
    if (gameList.current.length === 0) gameList.current = await loadGameList(signal);
    const identifiers = await recommendGames(wish, gameList.current, signal);
    answer.current = { wish, identifiers };
    return identifiers;
  };

  const findGames = (event?: FormEvent) => {
    event?.preventDefault();
    const wish = query.trim();
    if (!wish) return;
    void run(
      async (signal) => loadGames(await chooseGames(wish, signal), signal),
      (games) => {
        answer.current = null;
        setSuggestions(games);
      },
    );
  };

  const nothingFits = suggestions?.length === 0 ? t('recRoom:gameFinder.error') : null;
  const error = failure ? explain(failure, t) : nothingFits;
  return { query, setQuery, suggestions: suggestions ?? [], isLoading, error, findGames, cancel };
}
