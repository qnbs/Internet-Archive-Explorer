import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '@/hooks/useLanguage';
import { getItemCount } from '@/services/archiveService';
import { countAccountUploads, partsQuery } from '@/services/profileUploads';
import type { Profile, UploaderStats } from '@/types';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';
import {
  accountOf,
  getAccount,
  getProfileApiQuery,
  getVerifiedScreenname,
  isCollection,
  isSearchOnly,
  reviewerOf,
} from '@/utils/profileUtils';
import { promiseAllWithConcurrency } from '@/utils/requestQueue';

const STAT_MEDIA_TYPES: (keyof Pick<
  UploaderStats,
  'movies' | 'audio' | 'texts' | 'image' | 'software'
>)[] = ['movies', 'audio', 'texts', 'image', 'software'];

const countOrZero = (enabled: boolean, query: string): (() => Promise<number>) =>
  enabled ? () => getItemCount(query) : () => Promise.resolve(0);

const buildUploaderStatTasks = (
  profile: Profile,
  baseQuery: string,
): Array<() => Promise<number>> => {
  const screenname = getVerifiedScreenname(profile);
  const isSearch = isSearchOnly(profile);
  const escapedAccount = escapeArchiveQueryLiteral(getAccount(profile));
  const escapedScreenname = screenname ? escapeArchiveQueryLiteral(screenname) : '';

  return [
    () => getItemCount(baseQuery),
    ...STAT_MEDIA_TYPES.map((type) => {
      const clause = type === 'audio' ? '(audio OR etree)' : type;
      return () => getItemCount(`${baseQuery} AND mediatype:${clause}`);
    }),
    countOrZero(
      !isSearch || isCollection(profile),
      isCollection(profile)
        ? partsQuery(profile)
        : `uploader:("${escapedAccount}") AND mediatype:collection`,
    ),
    countOrZero(!isSearch && Boolean(escapedScreenname), `collection:("fav-${escapedScreenname}")`),
    countOrZero(!isSearch, `reviewer:("${escapeArchiveQueryLiteral(reviewerOf(profile))}")`),
  ];
};

/** The account service counts all media types in one answer. */
const countAccount = async (profile: Profile, account: string): Promise<UploaderStats> => {
  const [{ total, counts }, favorites, reviews] = await Promise.all([
    countAccountUploads(account),
    getItemCount(`collection:("fav-${escapeArchiveQueryLiteral(account.slice(1))}")`),
    getItemCount(`reviewer:("${escapeArchiveQueryLiteral(reviewerOf(profile))}")`),
  ]);
  const count = (...types: string[]) => types.reduce((sum, type) => sum + (counts[type] ?? 0), 0);
  return {
    total,
    movies: count('movies'),
    audio: count('audio', 'etree'),
    texts: count('texts'),
    image: count('image'),
    software: count('software'),
    collections: count('collection'),
    favorites,
    reviews,
  };
};

export const useUploaderStats = (profile: Profile) => {
  const { t } = useLanguage();
  const {
    data: stats,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery<UploaderStats, Error>({
    queryKey: ['uploaderStats', profile.type, getProfileApiQuery(profile)],
    queryFn: async () => {
      const account = accountOf(profile);
      if (account) return countAccount(profile, account);
      const tasks = buildUploaderStatTasks(profile, getProfileApiQuery(profile));
      const [total, movies, audio, texts, image, software, collections, favorites, reviews] =
        await promiseAllWithConcurrency(tasks, 3);
      return { total, movies, audio, texts, image, software, collections, favorites, reviews };
    },
  });

  return {
    stats: stats ?? null,
    isLoading,
    error: error ? formatArchiveError(error, t) : null,
    isRetrying: isFetching && !isLoading,
    refetch,
  };
};
