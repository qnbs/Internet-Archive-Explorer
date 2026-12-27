import type React from 'react';
import type { Profile } from '@/types';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';
import { getVerifiedScreenname } from '@/utils/profileUtils';
import { ProfileList } from './ProfileList';

export const UploaderFavorites: React.FC<{ profile: Profile }> = ({ profile }) => {
  const screenname = getVerifiedScreenname(profile);
  const query = screenname ? `collection:("fav-${escapeArchiveQueryLiteral(screenname)}")` : '';
  return <ProfileList query={query} isEnabled={Boolean(screenname)} />;
};
