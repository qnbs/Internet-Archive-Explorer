import type React from 'react';
import { ResultsGrid } from '@/components/ResultsGrid';
import { useLanguage } from '@/hooks/useLanguage';
import { usePagedList } from '@/hooks/usePagedList';
import { searchArchive } from '@/services/archiveService';
import { loadProfileHoldings } from '@/services/profileUploads';
import type { MediaType, Profile } from '@/types';
import { getAccount } from '@/utils/profileUtils';

const PAGE_SIZE = 12;

interface HoldingsProps {
  profile: Profile;
  mediaType: MediaType.Collection | MediaType.Web;
}

/** The collections or web pages of a profile, the newest first. */
export const ProfileHoldings: React.FC<HoldingsProps> = ({ profile, mediaType }) => {
  const { t } = useLanguage();
  const list = usePagedList({
    queryKey: ['profileHoldings', profile.type, getAccount(profile), mediaType],
    pageSize: PAGE_SIZE,
    loadPage: (page, signal) =>
      loadProfileHoldings(profile, mediaType, { page, limit: PAGE_SIZE }, { signal }),
  });
  return <ResultsGrid ariaLabel={t('common:searchResultsRegion')} {...list} />;
};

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
