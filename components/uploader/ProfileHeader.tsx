import { ArrowLeft, ExternalLink } from 'lucide-react';
import type React from 'react';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import type { OwnAccountActions, Profile, UploaderStats } from '@/types';
import { takeLostFocus } from '@/utils/focus';
import {
  describeProfile,
  getProfileApiQuery,
  getVerifiedScreenname,
  isCollection,
  isSearchOnly,
} from '@/utils/profileUtils';
import { FollowButton } from './FollowButton';
import { ProfileTile } from './ProfileTile';

/** Changing and forgetting are two different things, so each has its own button. */
const OwnAccount: React.FC<OwnAccountActions> = ({ onChange, onForget }) => {
  const { t } = useLanguage();
  return (
    <>
      <button type="button" onClick={onChange} className={SECONDARY_ACTION}>
        {t('myArchive:dashboard.change')}
      </button>
      <button type="button" onClick={onForget} className={SECONDARY_ACTION}>
        {t('myArchive:dashboard.forget')}
      </button>
    </>
  );
};

type Figure = 'total' | 'collections' | 'favorites' | 'reviews';

/** Only what the archive can really say about this profile. */
const figuresOf = (profile: Profile): Figure[] => {
  if (isCollection(profile)) return ['total', 'collections'];
  if (isSearchOnly(profile)) return ['total'];
  return getVerifiedScreenname(profile)
    ? ['total', 'collections', 'favorites', 'reviews']
    : ['total', 'collections', 'reviews'];
};

interface FiguresProps {
  profile: Profile;
  stats: UploaderStats | null;
  isLoading: boolean;
  isRetrying?: boolean;
  onRetry: () => void;
}

const Figures: React.FC<FiguresProps> = ({ profile, stats, isLoading, isRetrying, onRetry }) => {
  const { t, language } = useLanguage();
  // Without an answer nobody knows, and that is not zero.
  if (!stats && !isLoading) {
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-y-2 border-line py-3">
        <p role="alert">{t('uploaderDetail:stats.failed')}</p>
        <button
          type="button"
          // Stays while another try is running, so that the focus stays too.
          onClick={isRetrying ? undefined : onRetry}
          aria-disabled={isRetrying}
          className={`${SECONDARY_ACTION} aria-disabled:opacity-50`}
        >
          {t('common:retry')}
        </button>
      </div>
    );
  }
  return (
    <dl
      aria-busy={isLoading}
      className="flex flex-wrap gap-x-6 gap-y-1 border-y-2 border-line py-3 tabular-nums"
    >
      {figuresOf(profile).map((figure) => (
        <div key={figure} className="flex items-baseline gap-2">
          <dt className="text-soft">{t(`uploaderDetail:stats.${figure}`)}</dt>
          <dd className="min-w-8 font-bold text-ink">
            {stats ? stats[figure].toLocaleString(language) : '…'}
          </dd>
        </div>
      ))}
    </dl>
  );
};

interface ProfileHeaderProps extends FiguresProps {
  onBack?: () => void;
  ownAccount?: OwnAccountActions;
}

const addressOf = (profile: Profile): string => {
  const screenname = getVerifiedScreenname(profile);
  return screenname
    ? `https://archive.org/details/@${screenname}`
    : `https://archive.org/search?query=${encodeURIComponent(getProfileApiQuery(profile))}`;
};

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  profile,
  stats,
  isLoading,
  isRetrying,
  onRetry,
  onBack,
  ownAccount,
}) => {
  const { t } = useLanguage();
  return (
    <header className="space-y-4">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-11 items-center gap-2 rounded-md font-semibold text-link hover:underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden />
          {t('uploaderDetail:back')}
        </button>
      )}
      <div className="flex items-start gap-3">
        <ProfileTile profile={profile} />
        <div className="min-w-0 flex-1">
          <h1
            // What opened the profile is gone, and the focus with it.
            ref={!ownAccount || ownAccount.takesFocus ? takeLostFocus : undefined}
            tabIndex={-1}
            className="text-2xl font-bold text-ink outline-none [overflow-wrap:anywhere] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-board sm:text-3xl"
          >
            {profile.name}
          </h1>
          <p className="mt-1 max-w-3xl text-soft">
            {t(ownAccount ? 'myArchive:dashboard.note' : describeProfile(profile))}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {profile.type === 'uploader' && !ownAccount && <FollowButton profile={profile} />}
        <a
          href={addressOf(profile)}
          target="_blank"
          rel="noopener noreferrer"
          className={SECONDARY_ACTION}
        >
          {t('uploaderHub:links.original')}
          <ExternalLink className="h-4 w-4" aria-hidden />
        </a>
        {ownAccount && <OwnAccount {...ownAccount} />}
      </div>
      <Figures
        profile={profile}
        stats={stats}
        isLoading={isLoading}
        isRetrying={isRetrying}
        onRetry={onRetry}
      />
    </header>
  );
};
