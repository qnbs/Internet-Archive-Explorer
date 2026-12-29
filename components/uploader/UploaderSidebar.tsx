import { useAtomValue, useSetAtom } from 'jotai';
import React from 'react';
import { ArrowLeftIcon, ExternalLinkIcon, StarIcon } from '@/components/Icons';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import {
  addUploaderFavoriteAtom,
  removeUploaderFavoriteAtom,
  uploaderFavoriteSetAtom,
} from '@/store/favorites';
import type { Profile, UploaderStats } from '@/types';
import { takeLostFocus } from '@/utils/focus';
import { getProfileApiQuery, getVerifiedScreenname } from '@/utils/profileUtils';
import { DonutChart } from '../DonutChart';

interface UploaderSidebarProps {
  profile: Profile;
  stats: UploaderStats | null;
  isLoadingStats: boolean;
  onBack?: () => void;
  ownAccount?: OwnAccountActions;
}

export interface OwnAccountActions {
  /** After a yes or a change, but not when the page has just been opened. */
  takesFocus: boolean;
  /** Looks for another account. This one stays until then. */
  onChange: () => void;
  onForget: () => void;
}

/** Changing and forgetting are two different things, so each has its own button. */
const OwnAccount: React.FC<OwnAccountActions> = ({ onChange, onForget }) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-2 border-t border-line pt-4">
      <p className="text-sm text-soft">{t('myArchive:dashboard.note')}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onChange} className={SECONDARY_ACTION}>
          {t('myArchive:dashboard.change')}
        </button>
        <button type="button" onClick={onForget} className={SECONDARY_ACTION}>
          {t('myArchive:dashboard.forget')}
        </button>
      </div>
    </div>
  );
};

const StatDisplay: React.FC<{
  label: string;
  value: number;
  isLoading: boolean;
  locale: string;
}> = ({ label, value, isLoading, locale }) => (
  <div className="flex justify-between items-baseline">
    <span className="text-sm text-soft">{label}</span>
    {isLoading ? (
      <div className="h-4 w-10 bg-line rounded animate-pulse"></div>
    ) : (
      <span className="font-semibold text-ink">{value.toLocaleString(locale)}</span>
    )}
  </div>
);

const UploaderActions: React.FC<{
  showFavorite: boolean;
  isFavorite: boolean;
  uploaderUrl: string;
  onFavoriteClick: () => void;
}> = ({ showFavorite, isFavorite, uploaderUrl, onFavoriteClick }) => {
  const { t } = useLanguage();
  return (
    <div className="flex items-center flex-shrink-0">
      {showFavorite && (
        <button
          type="button"
          aria-pressed={isFavorite}
          onClick={onFavoriteClick}
          className="inline-flex min-h-11 min-w-11 items-center justify-center text-soft hover:text-link transition-colors rounded-full focus-visible:outline focus-visible:outline-board"
          aria-label={
            isFavorite ? t('uploaderProfileCard:unfavorite') : t('uploaderProfileCard:favorite')
          }
        >
          <StarIcon filled={isFavorite} className="w-6 h-6" />
        </button>
      )}
      <a
        href={uploaderUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 min-w-11 items-center justify-center text-soft hover:text-link transition-colors rounded-full focus-visible:outline focus-visible:outline-board"
        aria-label={t('uploaderHub:links.original')}
      >
        <ExternalLinkIcon className="w-6 h-6" />
      </a>
    </div>
  );
};

const UploaderDistributionCard: React.FC<{
  stats: UploaderStats | null;
  isLoading: boolean;
}> = ({ stats, isLoading }) => {
  const { t } = useLanguage();
  const chartData = stats
    ? [
        {
          label: t('uploaderDetail:stats.movies'),
          value: stats.movies,
          color: 'rgb(var(--chart-movies))',
        },
        {
          label: t('uploaderDetail:stats.audio'),
          value: stats.audio,
          color: 'rgb(var(--chart-audio))',
        },
        {
          label: t('uploaderDetail:stats.texts'),
          value: stats.texts,
          color: 'rgb(var(--chart-texts))',
        },
        {
          label: t('uploaderDetail:stats.images'),
          value: stats.image,
          color: 'rgb(var(--chart-images))',
        },
        {
          label: t('uploaderDetail:stats.software'),
          value: stats.software,
          color: 'rgb(var(--chart-software))',
        },
      ].filter((d) => d.value > 0)
    : [];

  return (
    <div className="border-t border-line pt-4 space-y-2">
      <h2 className="font-semibold text-ink mb-3">{t('uploaderDetail:stats.distribution')}</h2>
      {isLoading ? (
        <div className="h-40 bg-line rounded-lg animate-pulse"></div>
      ) : (
        <DonutChart data={chartData} />
      )}
    </div>
  );
};

const UploaderStatsSummary: React.FC<{
  stats: UploaderStats | null;
  isLoading: boolean;
  scanner: boolean;
  hasScreenname: boolean;
}> = ({ stats, isLoading, scanner, hasScreenname }) => {
  const { t, language } = useLanguage();
  const rows: Array<{ label: string; value: number }> = [
    {
      label: t(scanner ? 'uploaderHub:guide.scanner' : 'uploaderDetail:stats.uploads'),
      value: stats?.total ?? 0,
    },
  ];
  if (!scanner) {
    rows.push({ label: t('uploaderDetail:stats.collections'), value: stats?.collections ?? 0 });
    if (hasScreenname) {
      rows.push({ label: t('uploaderDetail:stats.favorites'), value: stats?.favorites ?? 0 });
    }
    rows.push({ label: t('uploaderDetail:stats.reviews'), value: stats?.reviews ?? 0 });
  }

  return (
    <>
      <UploaderDistributionCard stats={stats} isLoading={isLoading} />
      <div className="border-t border-line pt-4 space-y-2">
        <h2 className="font-semibold text-ink mb-2">{t('myArchive:dashboard.statsTitle')}</h2>
        {rows.map((row) => (
          <StatDisplay
            key={row.label}
            label={row.label}
            value={row.value}
            isLoading={isLoading}
            locale={language}
          />
        ))}
      </div>
    </>
  );
};

const useFollowing = (searchIdentifier: string) => {
  const { t } = useLanguage();
  const { addToast } = useToast();
  const isFavorite = useAtomValue(uploaderFavoriteSetAtom).has(searchIdentifier);
  const follow = useSetAtom(addUploaderFavoriteAtom);
  const unfollow = useSetAtom(removeUploaderFavoriteAtom);
  const toggle = () => {
    if (isFavorite) {
      unfollow(searchIdentifier);
      addToast(t('favorites:uploaderRemoved'), 'info');
      return;
    }
    follow(searchIdentifier);
    addToast(t('favorites:uploaderAdded'), 'success');
  };
  return { isFavorite, toggle };
};

const descriptionOf = ({ curatedData, type }: Profile): string => {
  if (curatedData?.descriptionKey) return curatedData.descriptionKey;
  return type === 'creator'
    ? 'uploaderProfileCard:genericCreatorDescription'
    : 'uploaderProfileCard:genericDescription';
};

export const UploaderSidebar: React.FC<UploaderSidebarProps> = ({
  profile,
  stats,
  isLoadingStats,
  onBack,
  ownAccount,
}) => {
  const { t } = useLanguage();
  const { isFavorite, toggle } = useFollowing(profile.searchIdentifier);

  const screen = getVerifiedScreenname(profile);
  const uploaderUrl = screen
    ? `https://archive.org/details/@${screen}`
    : `https://archive.org/search?query=${encodeURIComponent(getProfileApiQuery(profile))}`;
  const scanner = profile.curatedData?.searchField === 'scanner' && !profile.exactUploader;

  return (
    <div className="bg-raised p-5 rounded-xl border border-line space-y-4 lg:sticky lg:top-20">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-11 items-center space-x-2 text-sm font-semibold text-link hover:underline focus-visible:outline focus-visible:outline-board rounded-md"
        >
          <ArrowLeftIcon className="w-4 h-4" />
          <span>{t('uploaderDetail:back')}</span>
        </button>
      )}
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-grow">
          <h1
            ref={ownAccount?.takesFocus ? takeLostFocus : undefined}
            tabIndex={-1}
            className="text-xl font-bold text-ink break-words hyphens-auto outline-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-board"
          >
            {profile.name}
          </h1>
        </div>
        <UploaderActions
          showFavorite={profile.type === 'uploader' && !ownAccount}
          isFavorite={isFavorite}
          uploaderUrl={uploaderUrl}
          onFavoriteClick={toggle}
        />
      </div>

      {!ownAccount && <p className="text-sm text-soft">{t(descriptionOf(profile))}</p>}

      <UploaderStatsSummary
        stats={stats}
        isLoading={isLoadingStats}
        scanner={scanner}
        hasScreenname={Boolean(screen)}
      />
      {ownAccount && <OwnAccount {...ownAccount} />}
    </div>
  );
};
