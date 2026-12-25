import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { Spinner } from '@/components/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useDebounce } from '@/hooks/useDebounce';
import { useGames } from '@/hooks/useGames';
import { useLanguage } from '@/hooks/useLanguage';
import { gameFiltersAtom, NO_GAME_FILTERS } from '@/store/games';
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

const GamesFailed: React.FC<{ message: string; onRetry: () => void }> = ({ message, onRetry }) => {
  const { t } = useLanguage();
  return (
    <EmptyState isError title={t('common:loadFailed')} text={message}>
      <button type="button" onClick={onRetry} className={SECONDARY_ACTION}>
        {t('common:retry')}
      </button>
    </EmptyState>
  );
};

/** All games that match the filters. */
export const GameResults: React.FC = () => {
  const { t, language } = useLanguage();
  const filters = useAtomValue(gameFiltersAtom);
  const text = useDebounce(filters.text, 400);
  const { games, total, isBusy, hasAnswer, error, retry, lastElementRef } = useGames({
    ...filters,
    text,
  });

  return (
    <section aria-label={t('recRoom:title')} aria-busy={isBusy}>
      <p role="status" className="mb-4 text-soft">
        {hasAnswer &&
          t('recRoom:gamesFound', {
            count: total,
            formattedCount: total.toLocaleString(language),
          })}
      </p>
      {hasAnswer && games.length === 0 && <NoGames />}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(142px,1fr))] gap-y-7 md:grid-cols-[repeat(auto-fill,minmax(178px,1fr))]">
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
      {error && !isBusy && <GamesFailed message={error} onRetry={retry} />}
      {isBusy && (
        <div className="flex justify-center py-10">
          <Spinner size="lg" />
        </div>
      )}
    </section>
  );
};
