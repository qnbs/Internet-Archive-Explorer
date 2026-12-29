import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { Spinner } from '@/components/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { LoadFailed } from '@/components/ui/LoadFailed';
import { useDebounce } from '@/hooks/useDebounce';
import { useGames } from '@/hooks/useGames';
import { useLanguage } from '@/hooks/useLanguage';
import { gameFiltersAtom, NO_GAME_FILTERS } from '@/store/games';
import type { ArchiveItemSummary } from '@/types';
import { focusMainContent } from '@/utils/focus';
import { GameCard } from './GameCard';

const NoGames: React.FC = () => {
  const { t } = useLanguage();
  const setFilters = useSetAtom(gameFiltersAtom);
  return (
    <EmptyState title={t('recRoom:noGames')} text={t('recRoom:noGamesText')}>
      <button
        type="button"
        onClick={() => {
          focusMainContent();
          setFilters(NO_GAME_FILTERS);
        }}
        className={SECONDARY_ACTION}
      >
        {t('recRoom:clearFilters')}
      </button>
    </EmptyState>
  );
};

const GameGrid: React.FC<{
  games: ArchiveItemSummary[];
  lastElementRef: (node: HTMLElement | null) => void;
}> = ({ games, lastElementRef }) => (
  <ul className="grid grid-cols-[repeat(auto-fill,minmax(142px,1fr))] gap-y-7 md:grid-cols-[repeat(auto-fill,minmax(178px,1fr))] compact:grid-cols-[repeat(auto-fill,minmax(112px,1fr))] compact:gap-y-4 compact:md:grid-cols-[repeat(auto-fill,minmax(140px,1fr))]">
    {games.map((game, index) => (
      <li
        key={game.identifier}
        className="min-w-0"
        ref={index === games.length - 1 ? lastElementRef : null}
      >
        <GameCard game={game} canSave />
      </li>
    ))}
  </ul>
);

/** All games that match the filters. */
export const GameResults: React.FC = () => {
  const { t, language } = useLanguage();
  const filters = useAtomValue(gameFiltersAtom);
  const text = useDebounce(filters.text, 400);
  const { results, totalResults, isLoading, isLoadingMore, error, ...list } = useGames({
    ...filters,
    text,
  });

  return (
    <section aria-label={t('recRoom:title')} aria-busy={isLoading || isLoadingMore}>
      <p role="status" className="mb-4 text-soft">
        {list.hasAnswer &&
          t('recRoom:gamesFound', {
            count: totalResults,
            formattedCount: totalResults.toLocaleString(language),
          })}
      </p>
      {list.hasAnswer && results.length === 0 && <NoGames />}
      <GameGrid games={results} lastElementRef={list.lastElementRef} />
      {error && !isLoading && (
        <LoadFailed message={error} isRetrying={isLoadingMore} onRetry={list.onRetry} />
      )}
      {(isLoading || isLoadingMore) && (
        <div className="flex justify-center py-10">
          <Spinner size="lg" />
        </div>
      )}
    </section>
  );
};
