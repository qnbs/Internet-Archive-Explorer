import { UPLOADER_DATA } from '@/pages/uploaderData';
import type { Profile } from '@/types';
import { nameFromIdentifier } from '@/utils/profileUtils';

/**
 * Adds what the hub knows about an uploader.
 * Only for parts that load later: the list would weigh on every first visit.
 */
export const withCuratedData = (profile: Profile): Profile => {
  if (profile.type !== 'uploader' || profile.curatedData || profile.exactUploader) return profile;
  const curatedData = UPLOADER_DATA.find(
    ({ searchUploader }) => searchUploader === profile.searchIdentifier,
  );
  return curatedData ? { ...profile, name: curatedData.username, curatedData } : profile;
};

/** An uploader somebody follows or opens, by the name the archive finds them with. */
export const uploaderProfile = (searchIdentifier: string): Profile =>
  withCuratedData({
    name: nameFromIdentifier(searchIdentifier),
    searchIdentifier,
    type: 'uploader',
  });
