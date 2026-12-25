import type React from 'react';
import { Icon } from '@/components/icons/Icon';
import { PRIMARY_ACTION, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { useSavedItem } from '@/hooks/useSavedItem';
import type { ArchiveItemSummary } from '@/types';

interface FeatureSlotProps {
  item: ArchiveItemSummary;
  title: string;
  /** Why this find stands here: "Film of the day". */
  reason: string;
  picture: React.ReactNode;
  facts: React.ReactNode;
  action: { label: string; hasPlayIcon?: boolean; onClick: () => void };
  note?: string;
}

/** The one find that an area puts at the front. */
export const FeatureSlot: React.FC<FeatureSlotProps> = ({
  item,
  title,
  reason,
  picture,
  facts,
  action,
  note,
}) => {
  const { t } = useLanguage();
  const { isSaved, toggleSaved } = useSavedItem(item);
  return (
    <section
      aria-label={reason}
      className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8"
    >
      {picture}
      <div className="min-w-0 space-y-3">
        {/* Only the name is read out when another find takes this place. */}
        <div className="space-y-3" aria-live="polite">
          <p className="font-semibold text-link">{reason}</p>
          <h2 className="line-clamp-4 hyphens-auto break-words text-2xl font-bold leading-tight md:text-3xl">
            {title}
          </h2>
        </div>
        <p className="flex flex-wrap items-center gap-x-5 gap-y-2">{facts}</p>
        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={action.onClick}
            className={`flex-1 sm:flex-none ${PRIMARY_ACTION}`}
          >
            {action.hasPlayIcon && <Icon name="play" className="h-5 w-5" />}
            {action.label}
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
        {note && <p className="max-w-[52ch] text-soft">{note}</p>}
      </div>
    </section>
  );
};
