import type React from 'react';
import type { Profile } from '@/types';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';
import { ProfileList } from './ProfileList';

export const UploaderFavorites: React.FC<{ profile: Profile }> = ({ profile }) => {
  const username = profile.searchIdentifier.split('@')[0];
  const query = `collection:("fav-${escapeArchiveQueryLiteral(username)}")`;
  return <ProfileList query={query} isEnabled={profile.type === 'uploader'} />;
};
