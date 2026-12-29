import { useAtomValue, useSetAtom } from 'jotai';
import React from 'react';
import { AIInsightPanel } from '@/components/AIInsightPanel';
import { GameFilterBar } from '@/components/games/GameFilterBar';
import { GameFinder } from '@/components/games/GameFinder';
import { GameNightShelf } from '@/components/games/GameNightShelf';
import { GameResults } from '@/components/games/GameResults';
import { GameRow, GameShelf } from '@/components/games/GameShelf';
import { GameSlot } from '@/components/games/GameSlot';
import { AiCorner } from '@/components/hub/AiCorner';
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
import { AIGenerationType, MediaType } from '@/types';
import { focusMainContent } from '@/utils/focus';
import { buildGameQuery, GAME_SYSTEMS, type GameSystem } from '@/utils/games';
import { findOfTheDay } from '@/utils/shelves';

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
  const daily = findOfTheDay(items);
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

const GameAi: React.FC = () => {
  const { t } = useLanguage();
  const { items } = useDosFavourites();
  return (
    <AiCorner title={t('recRoom:ai.title')} text={t('recRoom:ai.text')}>
      <GameFinder />
      <div className="space-y-3">
        <h3 className="font-bold">{t('recRoom:aiInsight.title')}</h3>
        <p className="text-soft">{t('recRoom:aiInsight.description')}</p>
        <AIInsightPanel
          buttonLabel={t('recRoom:aiInsight.button')}
          items={items}
          generationFn={generateRetroGamingNote}
          generationType={AIGenerationType.RecRoomInsight}
        />
      </div>
    </AiCorner>
  );
};

const RecRoomView: React.FC = () => {
  const { t } = useLanguage();
  const setFilters = useSetAtom(gameFiltersAtom);
  const hasFilters = useAtomValue(hasGameFiltersAtom);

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
            <GameNightShelf />
            {GAME_SYSTEMS.map((system) => (
              <GameShelf key={system} system={system} onShowAll={() => showAll(system)} />
            ))}
          </>
        )}
        <GameAi />
      </div>
    </>
  );
};

export default RecRoomView;
