import { useAtom, useAtomValue } from 'jotai';
import type React from 'react';
import { useId, useMemo, useState } from 'react';
import { SourceGuide } from '@/components/discovery/SourceGuide';
import { Icon } from '@/components/icons/Icon';
import { LabelHeading } from '@/components/shelf/LabelHeading';
import { EmptyState } from '@/components/ui/EmptyState';
import { SECONDARY_ACTION, TOGGLE } from '@/components/ui/formStyles';
import { TabPanel, Tabs } from '@/components/ui/Tabs';
import { ProfileCard } from '@/components/uploader/ProfileCard';
import { useLanguage } from '@/hooks/useLanguage';
import { useNavigation } from '@/hooks/useNavigation';
import { useSources } from '@/hooks/useSources';
import { UPLOADER_CATEGORIES, UPLOADER_DATA } from '@/pages/uploaderData';
import { uploaderFavoritesAtom } from '@/store/favorites';
import { uploaderHubSearchQueryAtom } from '@/store/search';
import type { Profile, UploaderCategory } from '@/types';
import { uploaderProfile } from '@/utils/curatedProfiles';
import { isEmail } from '@/utils/profileUtils';
import { matchesWords } from '@/utils/sourceGuide';

function sortProfilesByName(profiles: readonly Profile[]): Profile[] {
  return [...profiles].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
  );
}

type CategoryChoice = UploaderCategory | 'all' | 'followed';

const ALL_PROFILES = UPLOADER_DATA.map(({ searchUploader }) => uploaderProfile(searchUploader));

const isFeatured = ({ curatedData }: Profile) => Boolean(curatedData?.featured);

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

/** The profiles that match the search, sorted into the choices above the list. */
const useProfiles = (query: string, followed: readonly string[]) => {
  const { t } = useLanguage();
  return useMemo(() => {
    const matches = ({ name, searchIdentifier, curatedData }: Profile) =>
      matchesWords(query, [
        name,
        // An address is not shown, so it must not explain a hit either.
        isEmail(searchIdentifier) ? '' : searchIdentifier,
        curatedData?.screenname ?? '',
        curatedData ? t(curatedData.descriptionKey) : '',
        curatedData ? t(`uploaderHub:categories.${curatedData.category}`) : '',
      ]);
    const all = ALL_PROFILES.filter(matches);
    const byCategory = (category: UploaderCategory) =>
      sortProfilesByName(all.filter(({ curatedData }) => curatedData?.category === category));
    return new Map<CategoryChoice, Profile[]>([
      ['all', all],
      ['followed', sortProfilesByName(followed.map(uploaderProfile).filter(matches))],
      ...UPLOADER_CATEGORIES.map((category) => [category, byCategory(category)] as const),
    ]);
  }, [query, followed, t]);
};

interface CategoryChoicesProps {
  profiles: ReadonlyMap<CategoryChoice, Profile[]>;
  active: CategoryChoice;
  onPick: (choice: CategoryChoice) => void;
}

const CategoryChoices: React.FC<CategoryChoicesProps> = ({ profiles, active, onPick }) => {
  const { t } = useLanguage();
  return (
    <fieldset className="flex min-w-0 flex-wrap gap-2">
      <legend className="sr-only">{t('uploaderHub:filters.category')}</legend>
      {[...profiles].map(([choice, { length }]) =>
        length === 0 && choice !== active && choice !== 'all' ? null : (
          <button
            key={choice}
            type="button"
            aria-pressed={choice === active}
            onClick={() => onPick(choice)}
            className={TOGGLE}
          >
            {t(`uploaderHub:categories.${choice}`)}
            <span className="font-normal tabular-nums">{length}</span>
          </button>
        ),
      )}
    </fieldset>
  );
};

type HubTab = 'profiles' | 'sources';

const UploaderHubView: React.FC = () => {
  const { t } = useLanguage();
  const { navigateToProfile } = useNavigation();
  const idBase = useId();
  // The search at the top of the page belongs to this view.
  const [query, setQuery] = useAtom(uploaderHubSearchQueryAtom);
  const [tab, setTab] = useState<HubTab>('profiles');
  const [category, setCategory] = useState<CategoryChoice>('all');
  const following = useAtomValue(uploaderFavoritesAtom);
  // Who is no longer followed stays in the list until it is opened again, with the focus on the star.
  const [listed, setListed] = useState(following);
  const profiles = useProfiles(query, category === 'followed' ? listed : following);
  const { found: sources, titleOf } = useSources(query);

  const shown = profiles.get(category) ?? [];
  const isStart = category === 'all' && query.trim() === '';
  const nameOf = (choice: CategoryChoice) => t(`uploaderHub:categories.${choice}`);
  const pickCategory = (choice: CategoryChoice) => {
    setListed(following);
    setCategory(choice);
  };
  const other: HubTab = tab === 'profiles' ? 'sources' : 'profiles';
  const counts = { profiles: profiles.get('all')?.length ?? 0, sources: sources.length };
  const isEmpty = tab === 'profiles' ? shown.length === 0 : sources.length === 0;

  return (
    <div className="space-y-6">
      <header className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-label text-label-ink">
          <Icon name="people" className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">{t('uploaderHub:title')}</h1>
          <p className="mt-1 max-w-3xl text-soft">{t('uploaderHub:description')}</p>
        </div>
      </header>

      <Tabs
        idBase={idBase}
        label={t('uploaderHub:tabs.label')}
        tabs={(['profiles', 'sources'] as const).map((id) => ({
          id,
          label: t(`uploaderHub:tabs.${id}`, { number: counts[id] }),
        }))}
        active={tab}
        onChange={setTab}
      />
      <TabPanel idBase={idBase} id={tab}>
        <div className="space-y-8">
          {tab === 'sources' && sources.length > 0 && (
            <SourceGuide found={sources} titleOf={titleOf} />
          )}
          {tab === 'profiles' && (
            <CategoryChoices profiles={profiles} active={category} onPick={pickCategory} />
          )}
          {tab === 'profiles' && isStart && (
            <>
              <ProfileSection
                title={t('uploaderHub:featured')}
                profiles={shown.filter(isFeatured)}
                onSelect={navigateToProfile}
              />
              <ProfileSection
                title={t('uploaderHub:moreContributors')}
                profiles={sortProfilesByName(shown.filter((profile) => !isFeatured(profile)))}
                onSelect={navigateToProfile}
              />
            </>
          )}
          {tab === 'profiles' && !isStart && !isEmpty && (
            <ProfileSection
              title={
                category === 'all'
                  ? t('uploaderHub:allUploaders')
                  : t('uploaderHub:categoryTitle', { category: nameOf(category) })
              }
              profiles={category === 'all' ? sortProfilesByName(shown) : shown}
              onSelect={navigateToProfile}
            />
          )}
          <div role="status">
            {isEmpty && (
              <EmptyState
                isCompact
                title={t(`uploaderHub:noResults.${tab}`)}
                text={t('uploaderHub:noResults.hint')}
              >
                {counts[other] > 0 && (
                  <button type="button" onClick={() => setTab(other)} className={SECONDARY_ACTION}>
                    {t(`uploaderHub:tabs.${other}`, { number: counts[other] })}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    pickCategory('all');
                  }}
                  className={SECONDARY_ACTION}
                >
                  {t('uploaderHub:guide.reset')}
                </button>
              </EmptyState>
            )}
          </div>
        </div>
      </TabPanel>
    </div>
  );
};

export default UploaderHubView;
