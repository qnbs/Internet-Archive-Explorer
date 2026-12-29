import { useQuery } from '@tanstack/react-query';
import { getItemCount } from '@/services/archiveService';
import { countAccountUploads } from '@/services/profileUploads';
import type { Profile, UploaderTab } from '@/types';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';
import {
  accountOf,
  getAccount,
  getProfileApiQuery,
  getVerifiedScreenname,
  reviewerOf,
} from '@/utils/profileUtils';

const getPostsQuery = (profile: Profile) =>
  `creator:("${escapeArchiveQueryLiteral(profile.searchIdentifier)}") AND mediatype:(texts) AND collection:(archiveteam_newsposts)`;
const getWebArchiveQuery = (profile: Profile) =>
  `uploader:("${escapeArchiveQueryLiteral(getAccount(profile))}") AND mediatype:(web)`;
const getReviewsQuery = (profile: Profile) =>
  `reviewer:("${escapeArchiveQueryLiteral(reviewerOf(profile))}")`;

const countWebPages = async (profile: Profile): Promise<number> => {
  const account = accountOf(profile);
  if (!account) return getItemCount(getWebArchiveQuery(profile));
  return (await countAccountUploads(account)).counts.web ?? 0;
};

const UPLOADS: UploaderTab[] = ['uploads'];
const ACCOUNT_WITH_FAVORITES: UploaderTab[] = ['uploads', 'collections', 'favorites'];
const ACCOUNT_NO_FAVORITES: UploaderTab[] = ['uploads', 'collections'];

export const useUploaderTabCounts = (profile: Profile) => {
  const scanner = profile.curatedData?.searchField === 'scanner' && !profile.exactUploader;
  const hasVerifiedScreenname = Boolean(getVerifiedScreenname(profile));
  const baseTabs = hasVerifiedScreenname ? ACCOUNT_WITH_FAVORITES : ACCOUNT_NO_FAVORITES;
  const { data, isLoading } = useQuery({
    queryKey: ['profileTabs', profile.type, getProfileApiQuery(profile)],
    enabled: !scanner,
    staleTime: 300_000,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const counts = await Promise.allSettled([
        getItemCount(getReviewsQuery(profile)),
        getItemCount(getPostsQuery(profile)),
        countWebPages(profile),
      ]);
      const extra: UploaderTab[] = ['reviews', 'posts', 'webArchive'];
      return [
        ...baseTabs,
        ...extra.filter((_, i) => {
          const result = counts[i];
          return result.status === 'fulfilled' && result.value > 0;
        }),
      ];
    },
  });
  return { visibleTabs: scanner ? UPLOADS : (data ?? baseTabs), isLoading: !scanner && isLoading };
};
