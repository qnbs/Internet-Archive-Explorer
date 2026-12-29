import type React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import type { Profile } from '@/types';
import { profileHref } from '@/utils/profileAddress';
import { describeProfile } from '@/utils/profileUtils';
import { FollowButton } from './FollowButton';
import { ProfileTile } from './ProfileTile';

interface ProfileCardProps {
  profile: Profile;
  onSelect: (profile: Profile) => void;
  /** Fits below the last heading of the page. */
  heading?: 'h2' | 'h3';
}

const LINK =
  'block min-h-11 w-full rounded-md text-left text-lg font-bold leading-tight text-ink [overflow-wrap:anywhere] after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-md focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:outline-board';

/** A link, so that it can be opened in a tab of its own. Without an address it is a button. */
const ProfileLink: React.FC<Pick<ProfileCardProps, 'profile' | 'onSelect'>> = ({
  profile,
  onSelect,
}) => {
  const href = profileHref(profile);
  if (!href) {
    return (
      <button type="button" onClick={() => onSelect(profile)} className={LINK}>
        {profile.name}
      </button>
    );
  }
  const handleClick = (event: React.MouseEvent) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onSelect(profile);
  };
  return (
    <a href={href} onClick={handleClick} className={LINK}>
      {profile.name}
    </a>
  );
};

/** One line of a list of people and institutions. All of it opens the profile. */
export const ProfileCard: React.FC<ProfileCardProps> = ({
  profile,
  onSelect,
  heading: Heading = 'h3',
}) => {
  const { t } = useLanguage();
  const kind =
    profile.curatedData?.searchField === 'scanner'
      ? 'uploaderHub:guide.scanner'
      : `uploaderHub:categories.${profile.curatedData?.category ?? 'community'}`;
  return (
    <article className="relative flex items-start gap-3 border-b-2 border-line py-3 hover:bg-raised">
      <ProfileTile profile={profile} />
      <div className="min-w-0 flex-1">
        <Heading>
          <ProfileLink profile={profile} onSelect={onSelect} />
        </Heading>
        <p className="line-clamp-3 text-ink">{t(describeProfile(profile))}</p>
        <p className="mt-1 text-sm text-soft">{t(kind)}</p>
      </div>
      <FollowButton profile={profile} isIconOnly />
    </article>
  );
};
