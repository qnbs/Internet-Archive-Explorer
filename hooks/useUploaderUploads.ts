import { useAtomValue, useSetAtom } from 'jotai';
import { useEffect, useState } from 'react';
import { loadProfileUploads } from '@/services/profileUploads';
import { profileSearchQueryAtom, uploadsOrderAtom } from '@/store/search';
import { rememberSortAtom, resultsPerPageAtom } from '@/store/settings';
import type { MediaType, Profile } from '@/types';
import { getProfileApiQuery } from '@/utils/profileUtils';
import { useDebounce } from './useDebounce';
import { usePagedList } from './usePagedList';

/** The order of the uploads. Belongs above the tabs, or it is lost when another tab opens. */
export const useUploadsOrder = () => {
  const rememberSort = useAtomValue(rememberSortAtom);
  const lastOrder = useAtomValue(uploadsOrderAtom);
  const keepOrder = useSetAtom(uploadsOrderAtom);
  const [sort, setSort] = useState(rememberSort ? lastOrder.sort : 'downloads');
  const [sortDirection, setSortDirection] = useState(rememberSort ? lastOrder.direction : 'desc');

  useEffect(() => {
    if (rememberSort) keepOrder({ sort, direction: sortDirection });
  }, [rememberSort, keepOrder, sort, sortDirection]);

  const toggleSortDirection = () => setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));

  return { sort, setSort, sortDirection, toggleSortDirection };
};

export type UploadsOrder = ReturnType<typeof useUploadsOrder>;

interface UploadsChoice extends Pick<UploadsOrder, 'sort' | 'sortDirection'> {
  media: MediaType | 'all';
  language?: string;
}

export const useUploaderUploads = (
  profile: Profile,
  { media, language, sort, sortDirection }: UploadsChoice,
) => {
  const resultsPerPage = useAtomValue(resultsPerPageAtom);
  const searchQuery = useAtomValue(profileSearchQueryAtom);
  const text = useDebounce(searchQuery, 400);
  const mediaType = media === 'all' ? undefined : media;
  const sortParam = `${sortDirection === 'desc' ? '-' : ''}${sort}`;

  return usePagedList({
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
};
