import { useAtomValue, useSetAtom } from 'jotai';
import { useEffect, useState } from 'react';
import { searchArchive } from '@/services/archiveService';
import { profileSearchQueryAtom, uploadsOrderAtom } from '@/store/search';
import { rememberSortAtom, resultsPerPageAtom } from '@/store/settings';
import type { Facets, MediaType, Profile } from '@/types';
import { getProfileApiQuery } from '@/utils/profileUtils';
import { buildArchiveQuery } from '@/utils/queryBuilder';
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

  const baseQuery = getProfileApiQuery(profile);
  const facets: Partial<Facets> = {
    language,
    mediaType: mediaTypeFilter === 'all' ? new Set() : new Set([mediaTypeFilter]),
  };
  const queryString = buildArchiveQuery({ base: baseQuery, text: debouncedSearchQuery, facets });
  const sortParam = `${sortDirection === 'desc' ? '-' : ''}${sort}`;

  const list = usePagedList({
    queryKey: ['uploaderUploads', queryString, sortParam, resultsPerPage],
    pageSize: resultsPerPage,
    loadPage: (page) => searchArchive(queryString, page, [sortParam], undefined, resultsPerPage),
  });

  return { ...list, sort, setSort, sortDirection, toggleSortDirection };
};
