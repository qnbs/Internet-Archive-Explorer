import { useAtomValue } from 'jotai';
import React, { useMemo, useState } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { FIELD, PRIMARY_ACTION } from '@/components/ui/formStyles';
import { ProfileCard } from '@/components/uploader/ProfileCard';
import { useDebounce } from '@/hooks/useDebounce';
import { useLanguage } from '@/hooks/useLanguage';
import { useNavigation } from '@/hooks/useNavigation';
import { UPLOADER_DATA } from '@/pages/uploaderData';
import { uploaderFavoritesAtom } from '@/store/favorites';
import type { Profile } from '@/types';
import { nameFromIdentifier } from '@/utils/profileUtils';

export const UploaderFavoritesTab: React.FC = () => {
  const { t } = useLanguage();
  const navigation = useNavigation();
  const favoriteUploaderIds = useAtomValue(uploaderFavoritesAtom);

  const [searchQuery, setSearchQuery] = useState('');
  const debouncedQuery = useDebounce(searchQuery, 300);

  const favoriteUploaderProfiles = useMemo(() => {
    return favoriteUploaderIds
      .map((id) => {
        const curatedUploader = UPLOADER_DATA.find((u) => u.searchUploader === id);
        const profile: Profile = {
          name: curatedUploader?.username || nameFromIdentifier(id),
          searchIdentifier: id,
          type: 'uploader',
          curatedData: curatedUploader,
        };
        return profile;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [favoriteUploaderIds]);

  const filteredProfiles = useMemo(() => {
    if (!debouncedQuery) return favoriteUploaderProfiles;
    const lowerQuery = debouncedQuery.toLowerCase();
    return favoriteUploaderProfiles.filter(
      (profile) => profile && profile.name.toLowerCase().includes(lowerQuery),
    );
  }, [favoriteUploaderProfiles, debouncedQuery]);

  if (favoriteUploaderProfiles.length === 0) {
    return (
      <EmptyState title={t('favorites:noFavUploaders')} text={t('favorites:noFavUploadersDesc')}>
        <button
          type="button"
          onClick={() => navigation.navigateTo('uploaderHub')}
          className={PRIMARY_ACTION}
        >
          {t('favorites:library.findPeople')}
        </button>
      </EmptyState>
    );
  }

  return (
    <div className="space-y-6">
      <input
        type="search"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder={t('favorites:searchUploadersPlaceholder')}
        aria-label={t('favorites:searchUploadersPlaceholder')}
        className={FIELD}
      />
      <ul className="grid gap-x-8 md:grid-cols-2">
        {filteredProfiles.map((profile) => (
          <li key={profile.searchIdentifier}>
            <ProfileCard heading="h2" profile={profile} onSelect={navigation.navigateToProfile} />
          </li>
        ))}
      </ul>
    </div>
  );
};
