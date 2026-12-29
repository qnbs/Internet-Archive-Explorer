import type React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { MediaType, type UploaderStats } from '@/types';

export type MediaChoice = MediaType | 'all';

const KINDS = [
  { type: MediaType.Movies, count: 'movies', label: 'movies', color: 'rgb(var(--chart-movies))' },
  { type: MediaType.Audio, count: 'audio', label: 'audio', color: 'rgb(var(--chart-audio))' },
  { type: MediaType.Texts, count: 'texts', label: 'texts', color: 'rgb(var(--chart-texts))' },
  { type: MediaType.Image, count: 'image', label: 'images', color: 'rgb(var(--chart-images))' },
  {
    type: MediaType.Software,
    count: 'software',
    label: 'software',
    color: 'rgb(var(--chart-software))',
  },
] as const;

const BUTTON =
  'inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-edge px-3 font-semibold text-ink hover:border-board hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-board aria-pressed:border-b-stripe aria-pressed:bg-label aria-pressed:text-label-ink';

interface MediaShareProps {
  stats: UploaderStats | null;
  isLoading: boolean;
  active: MediaChoice;
  onPick: (type: MediaChoice) => void;
}

/** How much of what there is. The names below the bar explain it and filter at the same time. */
export const MediaShare: React.FC<MediaShareProps> = ({ stats, isLoading, active, onPick }) => {
  const { t, language } = useLanguage();
  // If counting failed, every kind can still be chosen.
  const kinds = KINDS.filter(({ count, type }) =>
    stats ? stats[count] > 0 || type === active : !isLoading,
  );
  const present = stats ? KINDS.filter(({ count }) => stats[count] > 0) : [];
  return (
    <div className="space-y-3">
      {stats && present.length > 1 && (
        <div aria-hidden className="flex h-4 gap-0.5 overflow-hidden rounded-[3px]">
          {present.map(({ type, count, color }) => (
            // Even one find among thousands stays visible.
            <span
              key={type}
              className="min-w-1"
              style={{ backgroundColor: color, flex: `${stats[count]} 0 0` }}
            />
          ))}
        </div>
      )}
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">{t('uploaderDetail:filters.title')}</legend>
        <button
          type="button"
          aria-pressed={active === 'all'}
          onClick={() => onPick('all')}
          className={BUTTON}
        >
          {t('uploaderDetail:filters.allTypes')}
        </button>
        {kinds.map(({ type, count, label, color }) => (
          <button
            key={type}
            type="button"
            aria-pressed={active === type}
            onClick={() => onPick(type)}
            className={BUTTON}
          >
            <span
              aria-hidden
              className="h-3 w-3 rounded-[3px]"
              style={{ backgroundColor: color }}
            />
            {t(`uploaderDetail:stats.${label}`)}
            {stats && (
              <span className="font-normal tabular-nums">
                {stats[count].toLocaleString(language)}
              </span>
            )}
          </button>
        ))}
      </fieldset>
    </div>
  );
};
