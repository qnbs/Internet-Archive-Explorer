import type React from 'react';
import { MediaType, type Profile } from '@/types';
import { ProfileHoldings } from './ProfileList';

export const UploaderCollections: React.FC<{ profile: Profile }> = ({ profile }) => (
  <ProfileHoldings profile={profile} mediaType={MediaType.Collection} />
);
