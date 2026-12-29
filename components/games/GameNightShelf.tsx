import type React from 'react';
import { useState } from 'react';
import { TOGGLE } from '@/components/ui/formStyles';
import { WhenNear } from '@/components/ui/WhenNear';
import { useArchivalItems } from '@/hooks/useArchivalItems';
import { useLanguage } from '@/hooks/useLanguage';
import { GAME_NIGHTS, type GameNight, gameNightQuery } from '@/utils/gameNights';
import { ofTheDay } from '@/utils/ofTheDay';
import { GameRow } from './GameShelf';

const LoadedNight: React.FC = () => {
  const { t } = useLanguage();
  const [picked, setPicked] = useState<GameNight>();
  const night = picked ?? ofTheDay(GAME_NIGHTS, new Date());
  const { items, isLoading, error, refetch } = useArchivalItems(
    gameNightQuery(night),
    night.games.length,
  );
  const games = night.games.flatMap(
    (id) => items.find(({ identifier }) => identifier === id) ?? [],
  );

  return (
    <GameRow
      title={t('recRoom:night.title')}
      note={t(`recRoom:night.notes.${night.key}`)}
      controls={
        <div className="flex flex-wrap gap-2">
          {GAME_NIGHTS.map((one) => (
            <button
              key={one.key}
              type="button"
              aria-pressed={one === night}
              onClick={() => setPicked(one)}
              className={TOGGLE}
            >
              {t(`recRoom:night.names.${one.key}`)}
            </button>
          ))}
        </div>
      }
      games={games}
      isLoading={isLoading}
      error={error}
      onRetry={() => void refetch()}
    />
  );
};

/** Hand-picked games for one occasion. Each day begins with another one. */
export const GameNightShelf: React.FC = () => {
  const { t } = useLanguage();
  return (
    <WhenNear placeholder={<GameRow title={t('recRoom:night.title')} games={[]} isLoading />}>
      <LoadedNight />
    </WhenNear>
  );
};
