import { useAtomValue, useSetAtom } from 'jotai';
import React from 'react';
import { AIInsightPanel } from '@/components/AIInsightPanel';
import { GameFilterBar } from '@/components/games/GameFilterBar';
import { GameFinder } from '@/components/games/GameFinder';
import { GameResults } from '@/components/games/GameResults';
import { GameRow, GameShelf } from '@/components/games/GameShelf';
import { GameSlot } from '@/components/games/GameSlot';
import { useArchivalItems } from '@/hooks/useArchivalItems';
import { useLanguage } from '@/hooks/useLanguage';
import { generateRetroGamingNote } from '@/services/aiService';
import { libraryItemsAtom } from '@/store/favorites';
import {
  gameFiltersAtom,
  hasGameFiltersAtom,
  randomGameAtom,
  recentGamesAtom,
} from '@/store/games';
import { enableAiFeaturesAtom } from '@/store/settings';
import { AIGenerationType, type ArchiveItemSummary, MediaType } from '@/types';
import { focusMainContent } from '@/utils/focus';
import { buildGameQuery, GAME_SYSTEMS, type GameSystem } from '@/utils/games';

const DAY_IN_MS = 24 * 60 * 60 * 1000;

/** Another game each day, the same one all day long. */
const gameOfTheDay = (games: ArchiveItemSummary[]): ArchiveItemSummary | undefined =>
  games[Math.floor(Date.now() / DAY_IN_MS) % games.length];

const useDosFavourites = () => useArchivalItems(buildGameQuery({ system: 'dos' }), 15);

/** Chance beats habit, and habit beats the calendar. */
const FeaturedGame: React.FC = () => {
  const { t } = useLanguage();
  const random = useAtomValue(randomGameAtom);
  const [recent] = useAtomValue(recentGamesAtom);
  const hasFilters = useAtomValue(hasGameFiltersAtom);
  const { items, isLoading } = useDosFavourites();

  if (random) return <GameSlot game={random} reason={t('recRoom:slot.random')} />;
  if (hasFilters) return null;
  if (recent) return <GameSlot game={recent} reason={t('recRoom:slot.recent')} />;
  const daily = gameOfTheDay(items);
  if (daily) return <GameSlot game={daily} reason={t('recRoom:slot.daily')} />;
  return isLoading ? <div className="h-[430px] sm:h-[250px]" aria-hidden="true" /> : null;
};

const OwnShelves: React.FC = () => {
  const { t } = useLanguage();
  const recent = useAtomValue(recentGamesAtom);
  const setRecent = useSetAtom(recentGamesAtom);
  const library = useAtomValue(libraryItemsAtom);
  const saved = Object.values(library)
    .filter(({ mediatype, emulator }) => mediatype === MediaType.Software && !!emulator)
    .sort((a, b) => b.addedAt - a.addedAt);
  return (
    <>
      {recent.length > 0 && (
        <GameRow
          title={t('recRoom:recent')}
          games={recent}
          action={() => setRecent([])}
          actionLabel={t('recRoom:clearRecent')}
        />
      )}
      {saved.length > 0 && <GameRow title={t('recRoom:saved')} games={saved} />}
    </>
  );
};

/** Stays closed until somebody wants it: the Rec Room works without AI. */
const AiCorner: React.FC = () => {
  const { t } = useLanguage();
  const { items } = useDosFavourites();
  return (
    <details className="rounded-lg border-2 border-line">
      <summary className="flex min-h-12 cursor-pointer flex-wrap items-baseline gap-x-3 rounded-md px-4 py-3 hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-board">
        <span className="font-bold">{t('recRoom:ai.title')}</span>
        <span className="text-soft">{t('recRoom:ai.text')}</span>
      </summary>
      <div className="space-y-6 border-t-2 border-line p-4">
        <GameFinder />
        <AIInsightPanel
          title={t('recRoom:aiInsight.title')}
          description={t('recRoom:aiInsight.description')}
          buttonLabel={t('recRoom:aiInsight.button')}
          items={items}
          generationFn={generateRetroGamingNote}
          generationType={AIGenerationType.RecRoomInsight}
        />
      </div>
    </details>
  );
};

const RecRoomView: React.FC = () => {
  const { t } = useLanguage();
  const setFilters = useSetAtom(gameFiltersAtom);
  const hasFilters = useAtomValue(hasGameFiltersAtom);
  const isAiEnabled = useAtomValue(enableAiFeaturesAtom);

  const showAll = (system: GameSystem) => {
    setFilters((filters) => ({ ...filters, system }));
    window.scrollTo({ top: 0 });
    // The clicked button is about to disappear.
    focusMainContent();
  };

  return (
    <>
      <h1 className="sr-only">{t('recRoom:title')}</h1>
      <div className="space-y-8 pt-2">
        <FeaturedGame />
        <GameFilterBar />
        {hasFilters ? (
          <GameResults />
        ) : (
          <>
            <OwnShelves />
            {GAME_SYSTEMS.map((system) => (
              <GameShelf key={system} system={system} onShowAll={() => showAll(system)} />
            ))}
          </>
        )}
        {isAiEnabled && <AiCorner />}
      </div>
    </>
  );
};

export default RecRoomView;
