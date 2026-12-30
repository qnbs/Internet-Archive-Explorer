import type React from 'react';
import { ItemDetailDescriptionTab } from '@/components/ItemDetailDescriptionTab';
import { Spinner } from '@/components/Spinner';
import { LabelHeading } from '@/components/shelf/LabelHeading';
import { LoadFailed } from '@/components/ui/LoadFailed';
import { useItemMetadata } from '@/hooks/useItemMetadata';
import { useLanguage } from '@/hooks/useLanguage';
import { useNavigation } from '@/hooks/useNavigation';
import type { Profile } from '@/types';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
import { similarProfiles } from '@/utils/curatedProfiles';
import { isCollection } from '@/utils/profileUtils';
import { ProfileSection } from './ProfileSection';

/** What a collection says about itself in the archive. */
const OwnWords: React.FC<{ collection: string }> = ({ collection }) => {
  const { t } = useLanguage();
  const { data, error, isFetching, refetch } = useItemMetadata(collection);
  return (
    <section aria-label={t('uploaderDetail:about.ownWords')} aria-busy={isFetching}>
      <div className="mb-4 flex border-b-[3px] border-board">
        <LabelHeading>{t('uploaderDetail:about.ownWords')}</LabelHeading>
      </div>
      {data && (
        <>
          <p className="mb-3 text-sm text-soft">{t('uploaderDetail:about.source')}</p>
          <ItemDetailDescriptionTab description={data.metadata.description} />
        </>
      )}
      {!data && error && (
        <LoadFailed
          isCompact
          headingLevel={3}
          message={formatArchiveError(error, t)}
          isRetrying={isFetching}
          onRetry={() => void refetch()}
        />
      )}
      {!data && !error && (
        <div className="flex justify-center py-10">
          <Spinner size="lg" />
        </div>
      )}
    </section>
  );
};

/** More about a curated profile: its own words, and who does something similar. */
export const ProfileAbout: React.FC<{ profile: Profile }> = ({ profile }) => {
  const { t } = useLanguage();
  const { navigateToProfile } = useNavigation();
  const similar = similarProfiles(profile);
  return (
    <div className="space-y-8">
      {isCollection(profile) && <OwnWords collection={profile.searchIdentifier} />}
      {similar.length > 0 && (
        <ProfileSection
          title={t('uploaderDetail:about.similar')}
          profiles={similar}
          onSelect={navigateToProfile}
        />
      )}
    </div>
  );
};
