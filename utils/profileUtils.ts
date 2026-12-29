import type { Profile } from '@/types';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';

const SCREENNAME_PATTERN = /^[a-z0-9_-]+$/i;

/**
 * Returns a verified archive.org `@screenname` for public profile links and favorites lists.
 * Never derives a screenname by blindly splitting an email address before `@`.
 */
export const getVerifiedScreenname = (profile: Profile): string | undefined => {
  if (profile.type !== 'uploader') return undefined;
  const curated = profile.curatedData?.screenname?.trim();
  if (curated && SCREENNAME_PATTERN.test(curated)) return curated;
  const id = profile.searchIdentifier.trim();
  if (!id.includes('@') && SCREENNAME_PATTERN.test(id)) return id;
  return undefined;
};

/** The account whose collections and web pages belong to the profile. */
export const getAccount = (profile: Profile): string =>
  profile.curatedData?.account ?? profile.searchIdentifier;

export const buildMyArchiveVerificationQuery = (name: string): string => {
  const escapedName = escapeArchiveQueryLiteral(name);
  return `creator:("${escapedName}") OR uploader:("${escapedName}")`;
};

const buildUploaderVariants = (searchId: string, displayName: string): string => {
  const queries = new Set<string>([`creator:("${displayName}")`, `uploader:("${searchId}")`]);
  if (!searchId.includes('@')) {
    queries.add(`uploader:("${searchId}@archive.org")`);
  }
  if (displayName !== searchId) {
    queries.add(`uploader:("${displayName}")`);
    if (!displayName.includes('@')) {
      queries.add(`uploader:("${displayName}@archive.org")`);
    }
  }
  return `(${Array.from(queries).join(' OR ')})`;
};

/**
 * Constructs the correct API query string for a given profile.
 * This version is designed to be robust against metadata inconsistencies
 * by searching for both the display name and the specific search identifier
 * in the relevant fields.
 *
 * @param profile The profile object for the uploader or creator.
 * @returns A string formatted for the Internet Archive API 'q' parameter.
 */
export const getProfileApiQuery = (profile: Profile): string => {
  const searchId = escapeArchiveQueryLiteral(profile.searchIdentifier);
  const displayName = escapeArchiveQueryLiteral(profile.name);

  if (profile.type === 'uploader' && profile.exactUploader) {
    return `uploader:("${searchId}")`;
  }
  if (profile.curatedData?.searchField) {
    return `${profile.curatedData.searchField}:("${searchId}")`;
  }
  if (profile.type === 'creator') {
    return `creator:("${searchId}")`;
  }
  if (profile.type === 'uploader') {
    return buildUploaderVariants(searchId, displayName);
  }
  return `uploader:("${searchId}")`;
};
