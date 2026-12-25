import type React from 'react';
import type { Profile } from '@/types';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';
import { ProfileList } from './ProfileList';

export const UploaderPostsTab: React.FC<{ profile: Profile }> = ({ profile }) => {
  const query = `creator:("${escapeArchiveQueryLiteral(profile.searchIdentifier)}") AND mediatype:(texts) AND collection:(archiveteam_newsposts)`;
  return <ProfileList query={query} />;
};
