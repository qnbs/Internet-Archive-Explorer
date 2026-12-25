import type React from 'react';
import { Icon } from '@/components/icons/Icon';
import { PRIMARY_ACTION, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { useSavedItem } from '@/hooks/useSavedItem';
import type { ArchiveItemSummary } from '@/types';
import { gameTitle } from '@/utils/games';
import { Cartridge } from './Cartridge';
import { useStartGame } from './GameCard';
import { ControlsNote, useGameCredit } from './GameFacts';

/** The game that is in the machine right now, ready to start. */
export const GameSlot: React.FC<{ game: ArchiveItemSummary; reason: string }> = ({
  game,
  reason,
}) => {
  const { t } = useLanguage();
  const startGame = useStartGame();
  const creditOf = useGameCredit();
  const { isSaved, toggleSaved } = useSavedItem(game);
  return (
    <section
      aria-label={reason}
      className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8"
    >
      <Cartridge game={game} className="mx-auto w-48 shrink-0 sm:mx-0 sm:w-56 md:w-64" />
      <div className="min-w-0 space-y-3" aria-live="polite">
        <p className="font-semibold text-link">{reason}</p>
        <h2 className="hyphens-auto break-words text-2xl font-bold leading-tight md:text-3xl">
          {gameTitle(game.title)}
        </h2>
        <p className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span>{creditOf(game)}</span>
          <ControlsNote game={game} />
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={() => startGame(game)}
            className={`flex-1 sm:flex-none ${PRIMARY_ACTION}`}
          >
            <Icon name="play" className="h-5 w-5" />
            {t('recRoom:play')}
          </button>
          <button
            type="button"
            onClick={toggleSaved}
            className={`flex-1 sm:flex-none ${SECONDARY_ACTION}`}
          >
            <Icon name="save" className={`h-5 w-5 ${isSaved ? 'text-stripe' : ''}`} />
            {t(isSaved ? 'modals:details.saved' : 'modals:details.save')}
          </button>
        </div>
        <p className="max-w-[52ch] text-soft">{t('recRoom:firstStart')}</p>
      </div>
    </section>
  );
};
