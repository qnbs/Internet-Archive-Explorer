import type { Profile } from '@/types';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';

const SCREENNAME_PATTERN = /^[a-z0-9_-]+$/i;
// In the address of a profile a slash stands before the `@`. No account name has one inside.
const EMAIL_PATTERN = /[^\s@/]@[^\s@]/;

/** The account a profile stands for, if it is known for sure. Everything else is found by name. */
export const accountOf = ({ type, searchIdentifier }: Profile): string | undefined =>
  type === 'uploader' && /^@[^\s@]+$/.test(searchIdentifier) ? searchIdentifier : undefined;

/** Curated profiles that are found by another name today. Older lists and backups have the old one. */
const RENAMED_PROFILES: ReadonlyMap<string, string> = new Map([
  ['jason@textfiles.com', 'Jason Scott'],
  ['internetarchive@archive.org', 'The Internet Archive'],
  ['associate-jeff-kaplan@archive.org', '@jeff_kaplan'],
  ['brewster@archive.org', '@brewster'],
  ['jakej@archive.org', '@jakej'],
  ['jvaneerden@archive.org', '@jvaneerden'],
  ['librivox-api@archive.org', 'librivoxaudio'],
]);

export const currentIdentifier = (identifier: string): string =>
  RENAMED_PROFILES.get(identifier) ?? identifier;

/** Who a search identifier belongs to, for profiles that are only known by it. */
export const nameFromIdentifier = (identifier: string): string =>
  identifier.startsWith('@') ? identifier.slice(1) : identifier.split('@')[0];

/** Nobody should send their email address just to find a public profile. */
export const isEmail = (text: string): boolean => EMAIL_PATTERN.test(text);

/** The name in what somebody typed: a name, an `@name` or the address of a profile. */
export const readName = (text: string): string => {
  const inAddress = /\/details\/@([^/?#\s]+)/.exec(text)?.[1];
  return (inAddress ?? text).trim().replace(/^@/, '');
};

/** The archive writes the names of accounts like `@jason_scott`. */
export const readAccountName = (text: string): string =>
  `@${readName(text).toLowerCase().replace(/\s+/g, '_')}`;

/** A search that stands for no account, so nobody can say what else belongs to it. */
export const isSearchOnly = ({ curatedData, exactUploader }: Profile): boolean =>
  Boolean(curatedData?.searchField) && !curatedData?.account && !exactUploader;

/**
 * Returns a verified archive.org `@screenname` for public profile links and favorites lists.
 * Never derives a screenname by blindly splitting an email address before `@`.
 */
export const getVerifiedScreenname = (profile: Profile): string | undefined => {
  if (profile.type !== 'uploader' || isSearchOnly(profile)) return undefined;
  // The archive has confirmed this name, whatever characters it has.
  const confirmed = accountOf(profile);
  if (confirmed) return confirmed.slice(1);
  const known = [profile.curatedData?.screenname?.trim(), profile.searchIdentifier.trim()];
  return known.find((name) => name && SCREENNAME_PATTERN.test(name));
};

/** The item of the archive whose picture is that of the profile. */
export const pictureOf = (profile: Profile): string | undefined => {
  const known = profile.curatedData;
  if (known?.picture) return known.picture;
  return known?.searchField === 'collection' ? known.searchUploader : accountOf(profile);
};

/** A collection that somebody looks after, shown as a profile. */
export const isCollection = ({ curatedData, exactUploader }: Profile): boolean =>
  curatedData?.searchField === 'collection' && !exactUploader;

/** Whether the finds are what an account uploaded, and not what a search has found. */
export const showsUploads = ({ type, curatedData, exactUploader }: Profile): boolean =>
  type === 'uploader' && (!curatedData?.searchField || Boolean(exactUploader));

/** The account whose collections and web pages belong to the profile. */
export const getAccount = (profile: Profile): string =>
  profile.curatedData?.account ?? profile.searchIdentifier;

/** Reviews carry the name people see, not the one in the address. */
export const reviewerOf = (profile: Profile): string =>
  accountOf(profile) ? profile.name : profile.searchIdentifier;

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

/** The key of a sentence about the profile. */
export const describeProfile = ({ curatedData, type }: Profile): string => {
  if (curatedData) return curatedData.descriptionKey;
  return type === 'creator'
    ? 'uploaderProfileCard:genericCreatorDescription'
    : 'uploaderProfileCard:genericDescription';
};
