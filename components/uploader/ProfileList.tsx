import type React from 'react';
import { ResultsGrid } from '@/components/ResultsGrid';
import { useLanguage } from '@/hooks/useLanguage';
import { usePagedList } from '@/hooks/usePagedList';
import { searchArchive } from '@/services/archiveService';

const PAGE_SIZE = 12;

/** The finds of a profile that match a query, the newest first. */
export const ProfileList: React.FC<{ query: string; isEnabled?: boolean }> = ({
  query,
  isEnabled,
}) => {
  const { t } = useLanguage();
  const list = usePagedList({
    queryKey: ['profileList', query],
    pageSize: PAGE_SIZE,
    loadPage: (page) => searchArchive(query, page, ['-publicdate'], undefined, PAGE_SIZE),
    isEnabled,
  });
  return <ResultsGrid ariaLabel={t('common:searchResultsRegion')} {...list} />;
};
