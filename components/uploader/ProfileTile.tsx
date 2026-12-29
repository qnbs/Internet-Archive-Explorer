import type React from 'react';
import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/iconPaths';
import type { Profile, UploaderCategory } from '@/types';

const CATEGORY_ICONS: Record<UploaderCategory, IconName> = {
  archivist: 'crate',
  institution: 'books',
  music: 'audio',
  community: 'people',
  software: 'keyboard',
  video: 'film',
  history: 'scriptorium',
};

/** Shows what somebody collects. The archive has no portraits for most accounts. */
export const ProfileTile: React.FC<{ profile: Profile }> = ({ profile }) => (
  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-label text-label-ink">
    <Icon name={CATEGORY_ICONS[profile.curatedData?.category ?? 'community']} className="h-6 w-6" />
  </span>
);
