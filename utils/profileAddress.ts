import type { Profile } from '@/types';
import { currentIdentifier, isEmail, nameFromIdentifier } from '@/utils/profileUtils';

/**
 * An uploader by account or name. The page of the profile adds what the hub knows, see
 * `withCuratedData`. Here that list would weigh on every visit.
 */
export const plainUploader = (uploader: string): Profile => {
  const searchIdentifier = currentIdentifier(uploader);
  return { name: nameFromIdentifier(searchIdentifier), searchIdentifier, type: 'uploader' };
};

export const creatorProfile = (name: string): Profile => ({
  name,
  searchIdentifier: name,
  type: 'creator',
});

/** Some uploaders are only known by an email address. It must not end up in a link. */
const publicName = ({ searchIdentifier, curatedData }: Profile): string | undefined =>
  isEmail(searchIdentifier) ? curatedData?.username : searchIdentifier;

export const writeProfile = (params: URLSearchParams, profile: Profile | null): void => {
  params.delete('uploader');
  params.delete('creator');
  const name = profile && publicName(profile);
  if (name) params.set(profile.type, name);
};

export const readProfile = (params: URLSearchParams): Profile | null => {
  const creator = params.get('creator')?.trim();
  if (creator) return creatorProfile(creator);
  const uploader = params.get('uploader')?.trim();
  return uploader ? plainUploader(uploader) : null;
};

/** `undefined` for a profile that cannot have a link. */
export const profileHref = (profile: Profile): string | undefined => {
  const params = new URLSearchParams({ view: 'uploaderDetail' });
  writeProfile(params, profile);
  return params.has(profile.type) ? `?${params}` : undefined;
};
