import type React from 'react';
import { Icon } from '@/components/icons/Icon';
import { useLanguage } from '@/hooks/useLanguage';
import { useSavedItem } from '@/hooks/useSavedItem';
import type { ArchiveItemSummary } from '@/types';

/** Puts a find into the library or takes it out again. */
export const SaveButton: React.FC<{ item: ArchiveItemSummary; className?: string }> = ({
  item,
  className = '',
}) => {
  const { t } = useLanguage();
  const { isSaved, toggleSaved } = useSavedItem(item);

  return (
    <button
      type="button"
      onClick={toggleSaved}
      aria-pressed={isSaved}
      aria-label={t('itemCard:save', { title: item.title })}
      title={t(isSaved ? 'itemCard:removeFavorite' : 'itemCard:addFavorite')}
      className={`flex h-11 w-11 items-start justify-center focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-2 focus-visible:outline-board ${className}`}
    >
      <Icon
        name="save"
        className={`h-8 w-8 ${isSaved ? 'text-board' : 'fill-none stroke-soft stroke-[1.6] text-transparent hover:stroke-ink'}`}
      />
    </button>
  );
};
