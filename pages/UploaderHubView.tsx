import { useAtom } from 'jotai';
import type React from 'react';
import { useId, useMemo, useState } from 'react';
import { SourceGuide } from '@/components/discovery/SourceGuide';
import { Icon } from '@/components/icons/Icon';
import { LabelHeading } from '@/components/shelf/LabelHeading';
import { ChoiceField } from '@/components/ui/ChoiceField';
import { EmptyState } from '@/components/ui/EmptyState';
import { FIELD_LABEL, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { ProfileCard } from '@/components/uploader/ProfileCard';
import { useLanguage } from '@/hooks/useLanguage';
import { useNavigation } from '@/hooks/useNavigation';
import { UPLOADER_CATEGORIES, UPLOADER_DATA } from '@/pages/uploaderData';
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

const ProfileSection: React.FC<{
  title: string;
  profiles: Profile[];
  onSelect: (profile: Profile) => void;
}> = ({ title, profiles, onSelect }) => (
  <section aria-label={title}>
    <div className="flex border-b-[3px] border-board">
      <LabelHeading>{title}</LabelHeading>
    </div>
    <ul className="grid gap-x-8 md:grid-cols-2 2xl:grid-cols-3">
      {profiles.map((profile) => (
        <li key={profile.searchIdentifier}>
          <ProfileCard profile={profile} onSelect={onSelect} />
        </li>
      ))}
    </ul>
  </section>
);

const ALL_PROFILES = UPLOADER_DATA.map(uploaderToProfile);

type CategoryChoice = UploaderCategory | 'all';

const useProfiles = (query: string, category: CategoryChoice) => {
  const { t } = useLanguage();
  return useMemo(() => {
    const found = ALL_PROFILES.filter(({ name, searchIdentifier, curatedData }) => {
      if (category !== 'all' && curatedData?.category !== category) return false;
      return matchesWords(query, [
        name,
        searchIdentifier,
        curatedData?.screenname ?? '',
        curatedData ? t(curatedData.descriptionKey) : '',
        curatedData ? t(`uploaderHub:categories.${curatedData.category}`) : '',
      ]);
    });
    return splitProfiles(found, category, query);
  }, [query, category, t]);
};

const UploaderHubView: React.FC = () => {
  const { t } = useLanguage();
  const { navigateToProfile } = useNavigation();
  const categoryId = useId();
  // The search at the top of the page belongs to this view.
  const [query, setQuery] = useAtom(uploaderHubSearchQueryAtom);
  const [category, setCategory] = useState<CategoryChoice>('all');
  const { featuredProfiles, otherProfiles } = useProfiles(query, category);

  const nameOf = (choice: CategoryChoice) => t(`uploaderHub:categories.${choice}`);
  const allTitle =
    category === 'all'
      ? t('uploaderHub:allUploaders')
      : t('uploaderHub:categoryTitle', { category: nameOf(category) });
  const hasFeatured = featuredProfiles.length > 0;

  return (
    <div className="space-y-8">
      <header className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-label text-label-ink">
          <Icon name="people" className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">{t('uploaderHub:title')}</h1>
          <p className="mt-1 max-w-3xl text-soft">{t('uploaderHub:description')}</p>
        </div>
      </header>

      <div className="max-w-sm">
        <label htmlFor={categoryId} className={FIELD_LABEL}>
          {t('uploaderHub:filters.category')}
        </label>
        <ChoiceField
          id={categoryId}
          value={category}
          onPick={(next) => setCategory(next as CategoryChoice)}
          options={(['all', ...UPLOADER_CATEGORIES] as const).map((value) => ({
            value,
            label: nameOf(value),
          }))}
        />
      </div>

      {hasFeatured && (
        <ProfileSection
          title={t('uploaderHub:featured')}
          profiles={featuredProfiles}
          onSelect={navigateToProfile}
        />
      )}
      {otherProfiles.length > 0 && (
        <ProfileSection
          title={hasFeatured ? t('uploaderHub:moreContributors') : allTitle}
          profiles={otherProfiles}
          onSelect={navigateToProfile}
        />
      )}
      <div role="status">
        {!hasFeatured && otherProfiles.length === 0 && (
          <EmptyState
            isCompact
            title={t('uploaderHub:noResults.title')}
            text={t('uploaderHub:noResults.hint')}
          >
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
          </EmptyState>
        )}
      </div>
      <SourceGuide query={query} />
    </div>
  );
};

export default UploaderHubView;
