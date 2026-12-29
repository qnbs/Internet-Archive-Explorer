import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '@/hooks/useLanguage';
import { getAccountUploads } from '@/services/archiveService';
import { formatArchiveError } from '@/utils/archiveErrorMessage';

/** The public account behind a name such as `@jason_scott`, with its most popular uploads. */
export const useAccount = (account: string) => {
  const { t } = useLanguage();
  const { data, error, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['account', account],
    queryFn: ({ signal }) => getAccountUploads(account, { limit: 8 }, { signal }),
    enabled: Boolean(account),
  });
  return {
    uploads: data ?? undefined,
    /** The archive answered, and there is no such account. */
    isMissing: data === null,
    isLoading,
    isFetching,
    error: error ? formatArchiveError(error, t) : null,
    refetch,
  };
};
