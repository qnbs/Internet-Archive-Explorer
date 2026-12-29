import { ArrowDownWideNarrow, ArrowUpNarrowWide } from 'lucide-react';
import type React from 'react';
import { useId } from 'react';
import { ResultsGrid } from '@/components/ResultsGrid';
import { ChoiceField, LanguageField } from '@/components/ui/ChoiceField';
import { FIELD_LABEL, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { type UploadsOrder, useUploaderUploads } from '@/hooks/useUploaderUploads';
import type { Profile, UploaderStats } from '@/types';
import { type MediaChoice, MediaShare } from './MediaShare';

const ORDERS = [
  { value: 'downloads', label: 'downloads' },
  { value: 'week', label: 'week' },
  { value: 'publicdate', label: 'publicdate' },
  { value: 'addeddate', label: 'addeddate' },
  { value: 'titleSorter', label: 'title' },
] as const;

export interface UploadsFilter {
  media: MediaChoice;
  language?: string;
}

interface UploadsTabProps {
  profile: Profile;
  stats: UploaderStats | null;
  isLoadingStats: boolean;
  filter: UploadsFilter;
  onFilter: (filter: UploadsFilter) => void;
  order: UploadsOrder;
}

export const UploadsTab: React.FC<UploadsTabProps> = ({
  profile,
  stats,
  isLoadingStats,
  filter,
  onFilter,
  order,
}) => {
  const { t } = useLanguage();
  const id = useId();
  const { sort, setSort, sortDirection, toggleSortDirection } = order;
  const list = useUploaderUploads(profile, { ...filter, sort, sortDirection });
  const isAscending = sortDirection === 'asc';
  const DirectionIcon = isAscending ? ArrowUpNarrowWide : ArrowDownWideNarrow;
  return (
    <div className="space-y-6">
      <MediaShare
        stats={stats}
        isLoading={isLoadingStats}
        active={filter.media}
        onPick={(media) => onFilter({ ...filter, media })}
      />
      <div className="grid max-w-3xl gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor={`${id}-order`} className={FIELD_LABEL}>
            {t('uploaderDetail:sortBy')}
          </label>
          <div className="flex gap-2">
            <div className="min-w-0 flex-1">
              <ChoiceField
                id={`${id}-order`}
                value={sort}
                options={ORDERS.map(({ value, label }) => ({
                  value,
                  label: t(`uploaderDetail:sortCriteria.${label}`),
                }))}
                onPick={setSort}
              />
            </div>
            <button
              type="button"
              onClick={toggleSortDirection}
              className={`${SECONDARY_ACTION} w-11 shrink-0 !px-0`}
              aria-label={t('uploaderDetail:toggleSort', {
                direction: t(`uploaderDetail:${isAscending ? 'ascending' : 'descending'}`),
              })}
            >
              <DirectionIcon className="h-5 w-5" aria-hidden />
            </button>
          </div>
        </div>
        <div className="min-w-0">
          <label htmlFor={`${id}-language`} className={FIELD_LABEL}>
            {t('searchPopover:language')}
          </label>
          <LanguageField
            id={`${id}-language`}
            value={filter.language}
            onPick={(language) => onFilter({ ...filter, language })}
          />
        </div>
      </div>
      <ResultsGrid ariaLabel={t('common:searchResultsRegion')} {...list} />
    </div>
  );
};
