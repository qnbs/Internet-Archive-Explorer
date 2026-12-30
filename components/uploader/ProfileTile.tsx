import type React from 'react';
import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/iconPaths';
import type { Profile, UploaderCategory } from '@/types';
import { pictureOf } from '@/utils/profileUtils';
import { ArchivePicture } from './ArchivePicture';

const CATEGORY_ICONS: Record<UploaderCategory, IconName> = {
  archivist: 'crate',
  institution: 'books',
  music: 'audio',
  community: 'people',
  software: 'keyboard',
  video: 'film',
  history: 'scriptorium',
};

/** The picture of a profile, or what somebody collects if the archive has none. */
export const ProfileTile: React.FC<{ profile: Profile }> = ({ profile }) => (
  <ArchivePicture identifier={pictureOf(profile) ?? ''}>
    <Icon name={CATEGORY_ICONS[profile.curatedData?.category ?? 'community']} className="h-7 w-7" />
  </ArchivePicture>
);
