import {
  type AccountUploadsRequest,
  type ArchiveRequestOptions,
  ArchiveServiceError,
  getAccountUploads,
  searchArchive,
} from '@/services/archiveService';
import { type AccountUploads, type ArchiveSearchResponse, MediaType, type Profile } from '@/types';
import { SERVICE_I18N } from '@/types/archiveSchemas';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';
import { accountOf, getAccount, getProfileApiQuery, isCollection } from '@/utils/profileUtils';
import { buildArchiveQuery } from '@/utils/queryBuilder';

const ofAccount = async (
  account: string,
  request: AccountUploadsRequest,
  options?: ArchiveRequestOptions,
): Promise<AccountUploads> => {
  const uploads = await getAccountUploads(account, request, options);
  if (uploads) return uploads;
  // It was there when somebody opened the profile first.
  throw new ArchiveServiceError(`No account ${account}.`, 404, SERVICE_I18N.archive.missing);
};

/** How many uploads of each media type the account of a profile has. */
export const countAccountUploads = async (
  account: string,
): Promise<{ total: number; counts: Record<string, number> }> => {
  const { response, counts } = await ofAccount(account, { limit: 1 });
  return { total: response.numFound, counts };
};

/** The uploads of a profile: of its account if that is known, or else what is found by name. */
export const loadProfileUploads = (
  profile: Profile,
  { page = 1, limit, sort = '-downloads', mediaType, language, text }: AccountUploadsRequest,
  options?: ArchiveRequestOptions,
): Promise<ArchiveSearchResponse> => {
  const account = accountOf(profile);
  if (account) {
    return ofAccount(account, { page, limit, sort, mediaType, language, text }, options);
  }
  const query = buildArchiveQuery({
    base: getProfileApiQuery(profile),
    text,
    facets: { language, mediaType: new Set(mediaType ? [mediaType] : []) },
  });
  return searchArchive(query, page, [sort], undefined, limit, options);
};

/** The collections within a collection, such as one for each band. */
export const partsQuery = (profile: Profile): string =>
  `${getProfileApiQuery(profile)} AND mediatype:collection`;

/** Collections and web pages belong to the account, even if a profile shows works by name. */
export const loadProfileHoldings = (
  profile: Profile,
  mediaType: MediaType.Collection | MediaType.Web,
  { page, limit }: { page: number; limit: number },
  options?: ArchiveRequestOptions,
): Promise<ArchiveSearchResponse> => {
  if (isCollection(profile) && mediaType === MediaType.Collection) {
    return searchArchive(partsQuery(profile), page, ['-downloads'], undefined, limit, options);
  }
  const request = { page, limit, sort: '-publicdate', mediaType };
  const account = accountOf(profile);
  if (account) return ofAccount(account, request, options);
  const query = `uploader:("${escapeArchiveQueryLiteral(getAccount(profile))}") AND mediatype:${mediaType}`;
  return searchArchive(query, page, [request.sort], undefined, limit, options);
};
