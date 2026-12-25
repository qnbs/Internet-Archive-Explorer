import { useSetAtom } from 'jotai';
import React from 'react';
import { SaveButton } from '@/components/shelf/SaveButton';
import { useLanguage } from '@/hooks/useLanguage';
import { modalAtom } from '@/store/app';
import type { ArchiveItemSummary } from '@/types';
import { gameTitle } from '@/utils/games';
import { Cartridge } from './Cartridge';
import { useGameCredit } from './GameFacts';

const ALWAYS_OPEN_ON_ARCHIVE = ['1', 'true', 'yes', 'on'].includes(
  String(import.meta.env.VITE_RECROOM_OPEN_ON_ARCHIVE ?? '')
    .trim()
    .toLowerCase(),
);

/** Puts a game into the machine. */
export const useStartGame = () => {
  const setModal = useSetAtom(modalAtom);
  return (game: ArchiveItemSummary) => {
    if (ALWAYS_OPEN_ON_ARCHIVE) {
      const address = `https://archive.org/details/${encodeURIComponent(game.identifier)}`;
      window.open(address, '_blank', 'noopener,noreferrer');
      return;
    }
    setModal({ type: 'emulator', item: game });
  };
};

/** A cartridge on the shelf. A click starts the game. */
export const GameCard: React.FC<{ game: ArchiveItemSummary; canSave?: boolean }> = React.memo(
  ({ game, canSave = false }) => {
    const { t } = useLanguage();
    const startGame = useStartGame();
    const creditOf = useGameCredit();
    const title = gameTitle(game.title);
    return (
      <article className="relative h-full">
        <button
          type="button"
          onClick={() => startGame(game)}
          aria-label={t('recRoom:card.startItem', { title })}
          className="group flex h-full w-full flex-col items-stretch justify-start text-left focus-visible:outline-none"
        >
          <span className="block border-b-[5px] border-wall-line px-2">
            <Cartridge
              game={game}
              className="w-full transition-transform duration-150 group-hover:-translate-y-1.5 group-focus-visible:outline group-focus-visible:outline-[3px] group-focus-visible:outline-offset-2 group-focus-visible:outline-board motion-reduce:transform-none motion-reduce:transition-none"
            />
          </span>
          <span className={`block px-2 pt-2 ${canSave ? 'pr-11' : ''}`}>
            <span
              title={game.title}
              className="line-clamp-2 hyphens-auto break-words font-semibold leading-snug group-hover:underline"
            >
              {title}
            </span>
            <span className="block text-sm text-soft">{creditOf(game)}</span>
          </span>
        </button>
        {canSave && <SaveButton item={game} className="absolute right-0 bottom-0 top-auto" />}
      </article>
    );
  },
);
GameCard.displayName = 'GameCard';
