import { UPLOADER_DATA } from '@/pages/uploaderData';
import type { Profile } from '@/types';
import { nameFromIdentifier } from '@/utils/profileUtils';

/**
 * Adds what the hub knows about an uploader.
 * Only for parts that load later: the list would weigh on every first visit.
 */
export const withCuratedData = (profile: Profile): Profile => {
  if (profile.type !== 'uploader' || profile.exactUploader) return profile;
  // Somebody who is only known by an email address stands in links with the name.
  const curatedData =
    UPLOADER_DATA.find(({ searchUploader }) => searchUploader === profile.searchIdentifier) ??
    UPLOADER_DATA.find(({ username }) => username === profile.searchIdentifier);
  if (curatedData) {
    const { username: name, searchUploader: searchIdentifier } = curatedData;
    return { ...profile, name, searchIdentifier, curatedData };
  }
  // A page from the history can carry an entry that the hub no longer has, nor its text.
  return profile.curatedData ? { ...profile, curatedData: undefined } : profile;
};

/** An uploader somebody follows or opens, by the name the archive finds them with. */
export const uploaderProfile = (searchIdentifier: string): Profile =>
  withCuratedData({
    name: nameFromIdentifier(searchIdentifier),
    searchIdentifier,
    type: 'uploader',
  });

export const sortProfilesByName = (profiles: readonly Profile[]): Profile[] =>
  [...profiles].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));

/** The others of the same category. */
export const similarProfiles = ({ curatedData, searchIdentifier }: Profile): Profile[] =>
  sortProfilesByName(
    UPLOADER_DATA.filter(
      ({ category, searchUploader }) =>
        category === curatedData?.category && searchUploader !== searchIdentifier,
    ).map(({ searchUploader }) => uploaderProfile(searchUploader)),
  );
