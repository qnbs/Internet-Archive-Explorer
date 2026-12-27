import { useAtomValue, useSetAtom } from 'jotai';
import React from 'react';
import { ArrowLeftIcon, ExternalLinkIcon, StarIcon } from '@/components/Icons';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import {
  addUploaderFavoriteAtom,
  removeUploaderFavoriteAtom,
  uploaderFavoriteSetAtom,
} from '@/store/favorites';
import type { Profile, UploaderStats } from '@/types';
import { getProfileApiQuery, getVerifiedScreenname } from '@/utils/profileUtils';
import { DonutChart } from '../DonutChart';

interface UploaderSidebarProps {
  profile: Profile;
  stats: UploaderStats | null;
  isLoadingStats: boolean;
  onBack?: () => void;
  onDisconnect?: () => void;
}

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

export const UploaderSidebar: React.FC<UploaderSidebarProps> = ({
  profile,
  stats,
  isLoadingStats,
  onBack,
  onDisconnect,
}) => {
  const { t } = useLanguage();
  const { addToast } = useToast();
  const favoriteUploaderSet = useAtomValue(uploaderFavoriteSetAtom);
  const addUploaderFavorite = useSetAtom(addUploaderFavoriteAtom);
  const removeUploaderFavorite = useSetAtom(removeUploaderFavoriteAtom);

  const isFavorite = favoriteUploaderSet.has(profile.searchIdentifier);
  const handleFavoriteClick = () => {
    if (isFavorite) {
      removeUploaderFavorite(profile.searchIdentifier);
      addToast(t('favorites:uploaderRemoved'), 'info');
      return;
    }
    addUploaderFavorite(profile.searchIdentifier);
    addToast(t('favorites:uploaderAdded'), 'success');
  };

  const screen = getVerifiedScreenname(profile);
  const uploaderUrl = screen
    ? `https://archive.org/details/@${screen}`
    : `https://archive.org/search?query=${encodeURIComponent(getProfileApiQuery(profile))}`;
  const descriptionKey =
    profile.curatedData?.descriptionKey ||
    (profile.type === 'creator'
      ? 'uploaderProfileCard:genericCreatorDescription'
      : 'uploaderProfileCard:genericDescription');
  const scanner = profile.curatedData?.searchField === 'scanner' && !profile.exactUploader;
  const handleBackOrDisconnect = onDisconnect || onBack;
  const backOrDisconnectLabel = onDisconnect
    ? t('myArchive:dashboard.disconnect')
    : t('uploaderDetail:back');

  return (
    <div className="bg-raised p-5 rounded-xl border border-line space-y-4 lg:sticky lg:top-20">
      {handleBackOrDisconnect && (
        <button
          type="button"
          onClick={handleBackOrDisconnect}
          className="inline-flex min-h-11 items-center space-x-2 text-sm font-semibold text-link hover:underline focus-visible:outline focus-visible:outline-board rounded-md"
        >
          <ArrowLeftIcon className="w-4 h-4" />
          <span>{backOrDisconnectLabel}</span>
        </button>
      )}
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-grow">
          <h1 className="text-xl font-bold text-ink break-words hyphens-auto">{profile.name}</h1>
        </div>
        <UploaderActions
          showFavorite={profile.type === 'uploader'}
          isFavorite={isFavorite}
          uploaderUrl={uploaderUrl}
          onFavoriteClick={handleFavoriteClick}
        />
      </div>

      <p className="text-sm text-soft">{t(descriptionKey)}</p>

      <UploaderStatsSummary
        stats={stats}
        isLoading={isLoadingStats}
        scanner={scanner}
        hasScreenname={Boolean(screen)}
      />
    </div>
  );
};
