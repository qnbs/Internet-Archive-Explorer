import type React from 'react';
import { LabelHeading } from '@/components/shelf/LabelHeading';
import type { Profile } from '@/types';
import { ProfileCard } from './ProfileCard';

interface ProfileSectionProps {
  title: string;
  profiles: Profile[];
  onSelect: (profile: Profile) => void;
}

/** Profiles below a title. */
export const ProfileSection: React.FC<ProfileSectionProps> = ({ title, profiles, onSelect }) => (
  <section aria-label={title}>
    <div className="flex border-b-[3px] border-board">
      <LabelHeading>{title}</LabelHeading>
    </div>
    <ul className="grid gap-x-8 md:grid-cols-2 2xl:grid-cols-3">
      {profiles.map((profile) => (
        <li key={profile.searchIdentifier}>
          <ProfileCard profile={profile} onSelect={onSelect} />
        </li>
      ))}
    </ul>
  </section>
);
