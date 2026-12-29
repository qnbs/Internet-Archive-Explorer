import type React from 'react';
import { Cover } from '@/components/shelf/Cover';
import { creditOf } from '@/components/shelf/finds';
import { LoadFailed } from '@/components/ui/LoadFailed';
import { useArchivalItems } from '@/hooks/useArchivalItems';
import type { ArchiveItemSummary } from '@/types';
import { findOfTheDay, type ShelfSource } from '@/utils/shelves';
import { fitForShelf } from '@/utils/trust';
import { FeatureSlot } from './FeatureSlot';

interface DailyFindProps {
  source: ShelfSource;
  reason: string;
  actionLabel: string;
  hasPlayIcon?: boolean;
  onAction: (item: ArchiveItemSummary) => void;
  /** The shape of the picture. */
  shape: 'wide' | 'square' | 'tall';
  /** Shows the whole picture, for works of art. */
  isWhole?: boolean;
}

const SHAPES = {
  wide: 'aspect-[4/3] w-full sm:w-60 lg:w-96',
  square: 'mx-auto aspect-square w-52 sm:mx-0 sm:w-48 lg:w-64',
  tall: 'mx-auto aspect-[2/3] w-40 sm:mx-0 sm:w-40 lg:w-48',
} as const;

/** Puts another find of a shelf at the front each day. */
export const DailyFind: React.FC<DailyFindProps> = ({
  source,
  reason,
  actionLabel,
  hasPlayIcon,
  onAction,
  shape,
  isWhole,
}) => {
  const { items, isLoading, error, refetch } = useArchivalItems(source.query, 15, source.sorts);
  const frame = `shrink-0 rounded-md ${SHAPES[shape]}`;
  if (isLoading) {
    return (
      <div
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8"
        aria-busy="true"
        aria-label={reason}
        role="group"
      >
        <div className={`bg-line ${frame}`} />
        <div className="h-[188px]" />
      </div>
    );
  }
  const item = findOfTheDay(fitForShelf(items));
  if (!item) return error && <LoadFailed message={error} onRetry={() => void refetch()} />;
  return (
    <FeatureSlot
      item={item}
      title={item.title}
      reason={reason}
      picture={<Cover item={item} isWhole={isWhole} className={frame} />}
      facts={creditOf(item)}
      action={{ label: actionLabel, hasPlayIcon, onClick: () => onAction(item) }}
    />
  );
};
