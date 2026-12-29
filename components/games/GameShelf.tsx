import type React from 'react';
import { ContentCarousel } from '@/components/ContentCarousel';
import { WhenNear } from '@/components/ui/WhenNear';
import { useArchivalItems } from '@/hooks/useArchivalItems';
import { useLanguage } from '@/hooks/useLanguage';
import type { ArchiveItemSummary } from '@/types';
import { buildGameQuery, type GameSystem } from '@/utils/games';
import { GameCard } from './GameCard';

const SHELF_CARD = 'w-[142px] md:w-[178px] compact:w-[112px] compact:md:w-[140px]';

const LoadingGames: React.FC = () => (
  <div className="flex overflow-hidden" aria-hidden="true">
    {['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((key) => (
      <div key={key} className={`shrink-0 ${SHELF_CARD}`}>
        <div className="border-b-[5px] border-wall-line px-2">
          <div className="aspect-[120/124] rounded-t-lg bg-raised" />
        </div>
        <div className="h-[84px]" />
      </div>
    ))}
  </div>
);

interface GameRowProps {
  title: string;
  /** One line below the label. */
  note?: string;
  controls?: React.ReactNode;
  games: ArchiveItemSummary[];
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  action?: () => void;
  actionLabel?: string;
}

/** A labelled row of cartridges. */
export const GameRow: React.FC<GameRowProps> = ({
  title,
  note,
  controls,
  games,
  isLoading = false,
  error = null,
  onRetry,
  action,
  actionLabel,
}) => (
  <ContentCarousel
    title={title}
    note={note}
    controls={controls}
    items={games}
    isLoading={isLoading}
    error={error}
    onRetry={onRetry}
    viewMoreAction={action}
    viewMoreLabel={actionLabel}
    loadingRow={<LoadingGames />}
    renderItem={(game) => (
      <div className={`h-full ${SHELF_CARD}`}>
        <GameCard game={game} />
      </div>
    )}
  />
);

const LoadedShelf: React.FC<{ system: GameSystem; onShowAll: () => void }> = ({
  system,
  onShowAll,
}) => {
  const { t } = useLanguage();
  const { items, isLoading, error, refetch } = useArchivalItems(buildGameQuery({ system }), 15);
  return (
    <GameRow
      title={t(`recRoom:systems.${system}`)}
      games={items}
      isLoading={isLoading}
      error={error}
      onRetry={() => void refetch()}
      action={onShowAll}
      actionLabel={t('recRoom:showAll')}
    />
  );
};

/** The favourites of one system. */
export const GameShelf: React.FC<{ system: GameSystem; onShowAll: () => void }> = (props) => {
  const { t } = useLanguage();
  const title = t(`recRoom:systems.${props.system}`);
  return (
    <WhenNear placeholder={<GameRow title={title} games={[]} isLoading />}>
      <LoadedShelf {...props} />
    </WhenNear>
  );
};
