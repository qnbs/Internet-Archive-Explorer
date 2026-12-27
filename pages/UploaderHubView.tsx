import { useAtom } from 'jotai';
import React, { useMemo, useState } from 'react';
import { SourceGuide } from '@/components/discovery/SourceGuide';
import { UsersIcon } from '@/components/Icons';
import { UploaderProfileCard } from '@/components/UploaderProfileCard';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { UploaderHubSidebar } from '@/components/uploader/UploaderHubSidebar';
import { useLanguage } from '@/hooks/useLanguage';
import { useNavigation } from '@/hooks/useNavigation';
import { UPLOADER_DATA } from '@/pages/uploaderData';
import { uploaderHubSearchQueryAtom } from '@/store/search';
import type { Profile, UploaderCategory } from '@/types';
import { matchesWords } from '@/utils/sourceGuide';

function uploaderToProfile(u: (typeof UPLOADER_DATA)[number]): Profile {
  return {
    name: u.username,
    searchIdentifier: u.searchUploader,
    type: 'uploader',
    curatedData: u,
  };
}

function sortProfilesByName(profiles: readonly Profile[]): Profile[] {
  return [...profiles].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
  );
}

function splitProfiles(
  filtered: readonly Profile[],
  category: UploaderCategory | 'all',
  query: string,
): { featuredProfiles: Profile[]; otherProfiles: Profile[] } {
  const showFeaturedSplit =
    category === 'all' && query.trim() === '' && filtered.some((p) => p.curatedData?.featured);
  if (!showFeaturedSplit) {
    return { featuredProfiles: [], otherProfiles: sortProfilesByName(filtered) };
  }
  const orderIndex = new Map(UPLOADER_DATA.map((u, i) => [u.searchUploader, i]));
  const featuredProfiles = filtered
    .filter((p) => p.curatedData?.featured)
    .sort(
      (a, b) =>
        (orderIndex.get(a.searchIdentifier) ?? 0) - (orderIndex.get(b.searchIdentifier) ?? 0),
    );
  const otherProfiles = sortProfilesByName(filtered.filter((p) => !p.curatedData?.featured));
  return { featuredProfiles, otherProfiles };
}

const ProfileGridSection: React.FC<{
  headingId: string;
  title: string;
  profiles: Profile[];
  onSelect: (profile: Profile) => void;
}> = ({ headingId, title, profiles, onSelect }) => (
  <section aria-labelledby={headingId} className="space-y-4 scroll-mt-24">
    <h2 id={headingId} className="text-lg font-semibold text-ink">
      {title}
    </h2>
    <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
      {profiles.map((profile, index) => (
        <UploaderProfileCard
          key={profile.searchIdentifier}
          profile={profile}
          index={index}
          onSelect={onSelect}
        />
      ))}
    </div>
  </section>
);

const UploaderProfilesList: React.FC<{
  featuredProfiles: Profile[];
  otherProfiles: Profile[];
  category: UploaderCategory | 'all';
  onSelect: (profile: Profile) => void;
}> = ({ featuredProfiles, otherProfiles, category, onSelect }) => {
  const { t } = useLanguage();
  if (featuredProfiles.length === 0 && otherProfiles.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center rounded-xl border border-dashed border-edge bg-raised py-16 text-center"
        role="status"
      >
        <UsersIcon className="mb-4 h-14 w-14 text-soft" aria-hidden />
        <p className="text-lg font-medium text-ink">{t('uploaderHub:noResults.title')}</p>
        <p className="mt-2 max-w-md text-sm text-soft">{t('uploaderHub:noResults.hint')}</p>
      </div>
    );
  }
  const showFeaturedSection = featuredProfiles.length > 0;
  const secondaryHeading = showFeaturedSection
    ? t('uploaderHub:moreContributors')
    : category === 'all'
      ? t('uploaderHub:allUploaders')
      : t('uploaderHub:categoryTitle', { category: t(`uploaderHub:categories.${category}`) });

  return (
    <>
      {showFeaturedSection && (
        <ProfileGridSection
          headingId="uploader-hub-featured-heading"
          title={t('uploaderHub:featured')}
          profiles={featuredProfiles}
          onSelect={onSelect}
        />
      )}
      {(otherProfiles.length > 0 || !showFeaturedSection) && (
        <ProfileGridSection
          headingId="uploader-hub-all-heading"
          title={secondaryHeading}
          profiles={otherProfiles}
          onSelect={onSelect}
        />
      )}
    </>
  );
};

const UploaderHubView: React.FC = () => {
  const { t } = useLanguage();
  const { navigateToProfile } = useNavigation();
  const [query, setQuery] = useAtom(uploaderHubSearchQueryAtom);
  const [category, setCategory] = useState<UploaderCategory | 'all'>('all');

  const allProfiles = useMemo(() => UPLOADER_DATA.map(uploaderToProfile), []);

  const filtered = useMemo(() => {
    return allProfiles.filter((p) => {
      if (category !== 'all' && p.curatedData?.category !== category) return false;
      const u = p.curatedData;
      return matchesWords(query, [
        p.name,
        p.searchIdentifier,
        u?.screenname ?? '',
        u ? t(u.descriptionKey) : '',
        u ? t(`uploaderHub:categories.${u.category}`) : '',
      ]);
    });
  }, [allProfiles, category, query, t]);

  const { featuredProfiles, otherProfiles } = useMemo(
    () => splitProfiles(filtered, category, query),
    [category, filtered, query],
  );

  return (
    <div className="animate-page-fade-in flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-8">
      <div className="w-full lg:max-w-sm lg:flex-shrink-0">
        <UploaderHubSidebar
          query={query}
          setQuery={setQuery}
          category={category}
          setCategory={setCategory}
        />
      </div>

      <div className="min-w-0 flex-grow space-y-8">
        <header className="space-y-2 border-b border-line pb-6">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-label p-3">
              <UsersIcon className="h-8 w-8 text-link" aria-hidden />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-ink sm:text-3xl">{t('uploaderHub:title')}</h1>
              <p className="mt-1 max-w-3xl text-soft">{t('uploaderHub:description')}</p>
            </div>
          </div>
        </header>

        {(query || category !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('all');
            }}
            className={SECONDARY_ACTION}
          >
            {t('uploaderHub:guide.reset')}
          </button>
        )}
        <SourceGuide query={query} />
        <UploaderProfilesList
          featuredProfiles={featuredProfiles}
          otherProfiles={otherProfiles}
          category={category}
          onSelect={navigateToProfile}
        />
      </div>
    </div>
  );
};

export default UploaderHubView;
