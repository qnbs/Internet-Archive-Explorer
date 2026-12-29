import type React from 'react';
import { MediaType, type Profile } from '@/types';
import { ProfileHoldings } from './ProfileList';

export const UploaderWebArchiveTab: React.FC<{ profile: Profile }> = ({ profile }) => (
  <ProfileHoldings profile={profile} mediaType={MediaType.Web} />
);
