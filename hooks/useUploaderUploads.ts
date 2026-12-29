import { useAtomValue, useSetAtom } from 'jotai';
import { useEffect, useState } from 'react';
import { loadProfileUploads } from '@/services/profileUploads';
import { profileSearchQueryAtom, uploadsOrderAtom } from '@/store/search';
import { rememberSortAtom, resultsPerPageAtom } from '@/store/settings';
import type { MediaType, Profile } from '@/types';
import { getProfileApiQuery } from '@/utils/profileUtils';
import { useDebounce } from './useDebounce';
import { usePagedList } from './usePagedList';

export const useUploaderUploads = (
  profile: Profile,
  mediaTypeFilter: MediaType | 'all',
  language?: string,
) => {
  const resultsPerPage = useAtomValue(resultsPerPageAtom);
  const searchQuery = useAtomValue(profileSearchQueryAtom);
  const debouncedSearchQuery = useDebounce(searchQuery, 400);

  const rememberSort = useAtomValue(rememberSortAtom);
  const lastOrder = useAtomValue(uploadsOrderAtom);
  const keepOrder = useSetAtom(uploadsOrderAtom);
  const [sort, setSort] = useState(rememberSort ? lastOrder.sort : 'downloads');
  const [sortDirection, setSortDirection] = useState(rememberSort ? lastOrder.direction : 'desc');

  useEffect(() => {
    if (rememberSort) keepOrder({ sort, direction: sortDirection });
  }, [rememberSort, keepOrder, sort, sortDirection]);

  const toggleSortDirection = () => setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));

  const mediaType = mediaTypeFilter === 'all' ? undefined : mediaTypeFilter;
  const text = debouncedSearchQuery;
  const sortParam = `${sortDirection === 'desc' ? '-' : ''}${sort}`;

  const list = usePagedList({
    queryKey: [
      'uploaderUploads',
      getProfileApiQuery(profile),
      { mediaType, language, text, sortParam, resultsPerPage },
    ],
    pageSize: resultsPerPage,
    loadPage: (page, signal) =>
      loadProfileUploads(
        profile,
        { page, limit: resultsPerPage, sort: sortParam, mediaType, language, text },
        { signal },
      ),
  });

  return { ...list, sort, setSort, sortDirection, toggleSortDirection };
};
