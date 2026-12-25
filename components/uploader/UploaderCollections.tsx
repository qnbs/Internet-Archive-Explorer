import type React from 'react';
import type { Profile } from '@/types';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';
import { ProfileList } from './ProfileList';

export const UploaderCollections: React.FC<{ profile: Profile }> = ({ profile }) => {
  const query = `uploader:("${escapeArchiveQueryLiteral(profile.searchIdentifier)}") AND mediatype:collection`;
  return <ProfileList query={query} />;
};
