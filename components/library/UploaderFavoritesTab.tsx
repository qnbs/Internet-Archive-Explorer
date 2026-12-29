import { useAtomValue } from 'jotai';
import React, { useMemo, useState } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { FIELD, PRIMARY_ACTION } from '@/components/ui/formStyles';
import { useDebounce } from '@/hooks/useDebounce';
import { useLanguage } from '@/hooks/useLanguage';
import { useNavigation } from '@/hooks/useNavigation';
import { UPLOADER_DATA } from '@/pages/uploaderData';
import { uploaderFavoritesAtom } from '@/store/favorites';
import type { Profile } from '@/types';
import { nameFromIdentifier } from '@/utils/profileUtils';
import { UploaderProfileCard } from '../UploaderProfileCard';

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
        placeholder={t('favorites:searchUploadersPlaceholder', {
          count: favoriteUploaderProfiles.length,
        })}
        aria-label={t('favorites:searchUploadersPlaceholder', {
          count: favoriteUploaderProfiles.length,
        })}
        className={FIELD}
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredProfiles.map(
          (profile, index) =>
            profile && (
              <UploaderProfileCard
                key={profile.searchIdentifier}
                profile={profile}
                index={index}
                onSelect={navigation.navigateToProfile}
              />
            ),
        )}
      </div>
    </div>
  );
};
