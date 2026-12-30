import { useAtomValue } from 'jotai';
import type React from 'react';
import { useId, useMemo, useState } from 'react';
import { Spinner } from '@/components/Spinner';
import { TabPanel, Tabs } from '@/components/ui/Tabs';
import { ProfileAbout } from '@/components/uploader/ProfileAbout';
import { ProfileHeader } from '@/components/uploader/ProfileHeader';
import { UploaderCollections } from '@/components/uploader/UploaderCollections';
import { UploaderFavorites } from '@/components/uploader/UploaderFavorites';
import { UploaderPostsTab } from '@/components/uploader/UploaderPostsTab';
import { UploaderReviewsTab } from '@/components/uploader/UploaderReviewsTab';
import { UploaderWebArchiveTab } from '@/components/uploader/UploaderWebArchiveTab';
import { type UploadsFilter, UploadsTab } from '@/components/uploader/UploadsTab';
import { useLanguage } from '@/hooks/useLanguage';
import { useUploaderStats } from '@/hooks/useUploaderStats';
import { useUploaderTabCounts } from '@/hooks/useUploaderTabCounts';
import { useUploadsOrder } from '@/hooks/useUploaderUploads';
import { defaultUploaderDetailTabAtom } from '@/store/settings';
import type { OwnAccountActions, Profile, ProfileTab, View } from '@/types';
import { withCuratedData } from '@/utils/curatedProfiles';
import { showsUploads } from '@/utils/profileUtils';

/** The tab that opens first in the settings, if this profile has it. */
const useProfileTab = (profile: Profile) => {
  const preferred = useAtomValue(defaultUploaderDetailTabAtom);
  const { visibleTabs, isLoading } = useUploaderTabCounts(profile);
  const [picked, setPicked] = useState<ProfileTab>();
  const wanted = picked ?? preferred;
  const fallback = isLoading ? undefined : visibleTabs[0];
  return {
    tabs: visibleTabs,
    // Undefined until it is known whether the preferred tab exists.
    active: visibleTabs.includes(wanted) ? wanted : fallback,
    setPicked,
  };
};

const OTHER_TABS: Record<Exclude<ProfileTab, 'uploads'>, React.FC<{ profile: Profile }>> = {
  about: ProfileAbout,
  collections: UploaderCollections,
  favorites: UploaderFavorites,
  reviews: UploaderReviewsTab,
  posts: UploaderPostsTab,
  webArchive: UploaderWebArchiveTab,
};

interface UploaderDetailViewProps {
  profile: Profile;
  onBack: (returnView?: View) => void;
  returnView?: View;
  /** For the own account in My Archive, in place of the way back. */
  ownAccount?: OwnAccountActions;
}

const UploaderDetailView: React.FC<UploaderDetailViewProps> = ({
  profile: opened,
  onBack,
  returnView,
  ownAccount,
}) => {
  const { t } = useLanguage();
  // The own account is shown as the archive names it.
  const profile = useMemo(
    () => (ownAccount ? opened : withCuratedData(opened)),
    [opened, ownAccount],
  );
  const idBase = useId();
  const { stats, isLoading, isRetrying, refetch } = useUploaderStats(profile);
  const { tabs, active, setPicked } = useProfileTab(profile);
  // Filter and order stay while another tab is open.
  const [filter, setFilter] = useState<UploadsFilter>({ media: 'all' });
  const order = useUploadsOrder();
  const OtherTab = active && active !== 'uploads' ? OTHER_TABS[active] : undefined;

  return (
    <div className="space-y-6">
      <ProfileHeader
        profile={profile}
        stats={stats}
        isLoading={isLoading}
        isRetrying={isRetrying}
        onRetry={() => void refetch()}
        onBack={ownAccount ? undefined : () => onBack(returnView)}
        ownAccount={ownAccount}
      />
      {active ? (
        <>
          <Tabs
            idBase={idBase}
            label={t('uploaderDetail:aria.profileSections')}
            tabs={tabs.map((id) => ({
              id,
              label: t(
                `uploaderDetail:tabs.${id === 'uploads' && !showsUploads(profile) ? 'finds' : id}`,
              ),
            }))}
            active={active}
            onChange={setPicked}
          />
          <TabPanel idBase={idBase} id={active}>
            {OtherTab ? (
              <OtherTab profile={profile} />
            ) : (
              <UploadsTab
                profile={profile}
                stats={stats}
                isLoadingStats={isLoading}
                filter={filter}
                onFilter={setFilter}
                order={order}
              />
            )}
          </TabPanel>
        </>
      ) : (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      )}
    </div>
  );
};

export default UploaderDetailView;
