import React, { useMemo } from 'react';
import {
  AudioIcon,
  BookIcon,
  CollectionIcon,
  ImageIcon,
  JoystickIcon,
  MovieIcon,
  SortAscendingIcon,
  SortDescendingIcon,
} from '@/components/Icons';
import { ChoiceField } from '@/components/ui/ChoiceField';
import { useLanguage } from '@/hooks/useLanguage';
import type { MediaType, UploaderStats } from '@/types';

interface UploadsFilterControlsProps {
  stats: UploaderStats | null;
  activeFilter: MediaType | 'all';
  onFilterChange: (filter: MediaType | 'all') => void;
  sort: string;
  setSort: (s: string) => void;
  sortDirection: 'asc' | 'desc';
  toggleSortDirection: () => void;
}

export const UploadsFilterControls: React.FC<UploadsFilterControlsProps> = ({
  stats,
  activeFilter,
  onFilterChange,
  sort,
  setSort,
  sortDirection,
  toggleSortDirection,
}) => {
  const { t, language } = useLanguage();

  const SORT_OPTIONS = useMemo(
    () => [
      { value: 'downloads', label: t('uploaderDetail:sortCriteria.downloads') },
      { value: 'week', label: t('uploaderDetail:sortCriteria.week') },
      { value: 'publicdate', label: t('uploaderDetail:sortCriteria.publicdate') },
      { value: 'addeddate', label: t('uploaderDetail:sortCriteria.addeddate') },
      { value: 'titleSorter', label: t('uploaderDetail:sortCriteria.title') },
    ],
    [t],
  );

  const statItems = useMemo(
    () =>
      [
        {
          key: 'total',
          type: 'all',
          icon: <CollectionIcon className="w-4 h-4" />,
          label: t('uploaderDetail:filters.allTypes'),
        },
        {
          key: 'movies',
          type: 'movies',
          icon: <MovieIcon className="w-4 h-4" />,
          label: t('uploaderDetail:stats.movies'),
        },
        {
          key: 'audio',
          type: 'audio',
          icon: <AudioIcon className="w-4 h-4" />,
          label: t('uploaderDetail:stats.audio'),
        },
        {
          key: 'texts',
          type: 'texts',
          icon: <BookIcon className="w-4 h-4" />,
          label: t('uploaderDetail:stats.texts'),
        },
        {
          key: 'image',
          type: 'image',
          icon: <ImageIcon className="w-4 h-4" />,
          label: t('uploaderDetail:stats.images'),
        },
        {
          key: 'software',
          type: 'software',
          icon: <JoystickIcon className="w-4 h-4" />,
          label: t('uploaderDetail:stats.software'),
        },
      ] as {
        key: keyof UploaderStats;
        icon: React.ReactNode;
        label: string;
        type: MediaType | 'all';
      }[],
    [t],
  );

  return (
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      <div className="flex items-center flex-wrap gap-2">
        <span className="text-sm text-soft font-semibold mr-2 shrink-0">
          {t('uploaderDetail:filters.title')}:
        </span>
        {statItems.map((stat) => {
          const count = stats ? stats[stat.key] : 0;
          if (count === 0 && stat.key !== 'total') return null;
          const isActive = activeFilter === stat.type;
          return (
            <button
              key={stat.key}
              type="button"
              aria-pressed={isActive}
              onClick={() => onFilterChange(stat.type)}
              disabled={count === 0}
              className={`inline-flex min-h-11 items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors focus-visible:outline focus-visible:outline-board disabled:opacity-50 disabled:cursor-not-allowed ${
                isActive
                  ? 'border-edge border-b-4 border-b-stripe bg-label text-label-ink'
                  : 'border-edge bg-page text-ink hover:bg-raised'
              }`}
            >
              {stat.icon}
              <span>{stat.label}</span>
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full ${isActive ? 'bg-label-ink/10' : 'bg-line'}`}
              >
                {count > 0 ? count.toLocaleString(language) : '0'}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-start lg:justify-end gap-2 shrink-0">
        <span className="text-sm text-soft">{t('uploaderDetail:sortBy')}:</span>
        <ChoiceField
          compact
          value={sort}
          options={SORT_OPTIONS}
          onPick={setSort}
          aria-label={t('uploaderDetail:sortBy')}
        />
        <button
          type="button"
          onClick={toggleSortDirection}
          className="inline-flex min-h-11 min-w-11 items-center justify-center bg-field border-2 border-edge rounded-lg text-ink hover:border-board focus-visible:outline focus-visible:outline-board"
          aria-label={t('uploaderDetail:toggleSort', {
            direction:
              sortDirection === 'asc'
                ? t('uploaderDetail:ascending')
                : t('uploaderDetail:descending'),
          })}
        >
          {sortDirection === 'asc' ? (
            <SortAscendingIcon className="w-5 h-5" />
          ) : (
            <SortDescendingIcon className="w-5 h-5" />
          )}
        </button>
      </div>
    </div>
  );
};
