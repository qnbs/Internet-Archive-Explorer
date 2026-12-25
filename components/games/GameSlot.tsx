import type React from 'react';
import { FeatureSlot } from '@/components/hub/FeatureSlot';
import { useLanguage } from '@/hooks/useLanguage';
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
  return (
    <FeatureSlot
      item={game}
      title={gameTitle(game.title)}
      reason={reason}
      picture={<Cartridge game={game} className="mx-auto w-48 shrink-0 sm:mx-0 sm:w-56 md:w-64" />}
      facts={
        <>
          <span>{creditOf(game)}</span>
          <ControlsNote game={game} />
        </>
      }
      action={{ label: t('recRoom:play'), hasPlayIcon: true, onClick: () => startGame(game) }}
      note={t('recRoom:firstStart')}
    />
  );
};
