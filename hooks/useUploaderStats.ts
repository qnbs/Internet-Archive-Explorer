import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '@/hooks/useLanguage';
import { getItemCount } from '@/services/archiveService';
import type { Profile, UploaderStats } from '@/types';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';
import { getAccount, getProfileApiQuery, getVerifiedScreenname } from '@/utils/profileUtils';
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
  const isScanner = profile.curatedData?.searchField === 'scanner' && !profile.exactUploader;
  const escapedSearchId = escapeArchiveQueryLiteral(profile.searchIdentifier);
  const escapedAccount = escapeArchiveQueryLiteral(getAccount(profile));
  const escapedScreenname = screenname ? escapeArchiveQueryLiteral(screenname) : '';

  return [
    () => getItemCount(baseQuery),
    ...STAT_MEDIA_TYPES.map((type) => {
      const clause = type === 'audio' ? '(audio OR etree)' : type;
      return () => getItemCount(`${baseQuery} AND mediatype:${clause}`);
    }),
    countOrZero(!isScanner, `uploader:("${escapedAccount}") AND mediatype:collection`),
    countOrZero(
      !isScanner && Boolean(escapedScreenname),
      `collection:("fav-${escapedScreenname}")`,
    ),
    countOrZero(!isScanner, `reviewer:("${escapedSearchId}")`),
  ];
};

export const useUploaderStats = (profile: Profile) => {
  const { t } = useLanguage();
  const {
    data: stats,
    isLoading,
    error,
    refetch,
  } = useQuery<UploaderStats, Error>({
    queryKey: ['uploaderStats', profile.type, getProfileApiQuery(profile)],
    queryFn: async () => {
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
    refetch,
  };
};
