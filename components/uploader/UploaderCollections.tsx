import type React from 'react';
import type { Profile } from '@/types';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';
import { getAccount } from '@/utils/profileUtils';
import { ProfileList } from './ProfileList';

export const UploaderCollections: React.FC<{ profile: Profile }> = ({ profile }) => {
  const query = `uploader:("${escapeArchiveQueryLiteral(getAccount(profile))}") AND mediatype:collection`;
  return <ProfileList query={query} />;
};
