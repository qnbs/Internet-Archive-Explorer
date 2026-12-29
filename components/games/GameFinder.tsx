import type React from 'react';
import { useId } from 'react';
import { AiWorking } from '@/components/ai/AiTask';
import { FIELD, FIELD_LABEL, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useGameFinder } from '@/hooks/useGameFinder';
import { useLanguage } from '@/hooks/useLanguage';
import { GameRow } from './GameShelf';

/** The model picks from the archive's own list, so it cannot invent a game. */
export const GameFinder: React.FC = () => {
  const { t } = useLanguage();
  const fieldId = useId();
  const { query, setQuery, suggestions, isLoading, error, findGames, cancel } = useGameFinder();

  return (
    <div className="space-y-5">
      <form onSubmit={findGames}>
        <label htmlFor={fieldId} className={FIELD_LABEL}>
          {t('recRoom:gameFinder.description')}
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id={fieldId}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('recRoom:gameFinder.placeholder')}
            readOnly={isLoading}
            className={FIELD}
          />
          <button
            type="submit"
            aria-disabled={isLoading || !query.trim()}
            className={`shrink-0 ${SECONDARY_ACTION}`}
          >
            {t('recRoom:gameFinder.button')}
          </button>
        </div>
      </form>
      {isLoading && <AiWorking work="games" onCancel={cancel} />}
      {error && !isLoading && <p role="alert">{error}</p>}
      {!error && !isLoading && suggestions.length > 0 && (
        <GameRow title={t('recRoom:gameFinder.resultsTitle')} games={suggestions} />
      )}
    </div>
  );
};
