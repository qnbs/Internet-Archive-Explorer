import { useAtomValue, useSetAtom } from 'jotai';
import React from 'react';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import {
  addUploaderFavoriteAtom,
  removeUploaderFavoriteAtom,
  uploaderFavoriteSetAtom,
} from '@/store/favorites';
import type { Profile } from '@/types';
import { StarIcon, UsersIcon } from './Icons';

interface UploaderProfileCardProps {
  profile: Profile;
  onSelect: (profile: Profile) => void;
  index: number;
}

export const UploaderProfileCard: React.FC<UploaderProfileCardProps> = React.memo(
  ({ profile, onSelect, index }) => {
    const { t } = useLanguage();
    const { addToast } = useToast();
    const favoriteUploaderSet = useAtomValue(uploaderFavoriteSetAtom);
    const addUploaderFavorite = useSetAtom(addUploaderFavoriteAtom);
    const removeUploaderFavorite = useSetAtom(removeUploaderFavoriteAtom);

    const isFavorite = favoriteUploaderSet.has(profile.searchIdentifier);

    const descriptionKey =
      profile.curatedData?.descriptionKey ||
      (profile.type === 'creator'
        ? 'uploaderProfileCard:genericCreatorDescription'
        : 'uploaderProfileCard:genericDescription');

    const category = profile.curatedData?.category || 'community';

    const handleFavoriteClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (isFavorite) {
        removeUploaderFavorite(profile.searchIdentifier);
        addToast(t('favorites:uploaderRemoved'), 'info');
      } else {
        addUploaderFavorite(profile.searchIdentifier);
        addToast(t('favorites:uploaderAdded'), 'success');
      }
    };

    return (
      <article
        className="bg-raised rounded-lg p-5 shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 motion-reduce:transition-none motion-reduce:transform-none motion-reduce:hover:translate-y-0 group animate-fade-in relative border border-line"
        style={{ animationDelay: `${Math.min((index % 24) * 30, 500)}ms` }}
      >
        <div className="flex gap-2 items-stretch">
          <button
            type="button"
            className="flex min-h-[44px] min-w-0 flex-1 cursor-pointer rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-board focus-visible:ring-offset-2 focus-visible:ring-offset-page ia-focus-visible-enhanced"
            onClick={() => onSelect(profile)}
            aria-label={t('uploaderProfileCard:viewProfile', { name: profile.name })}
          >
            <div className="flex w-full items-start space-x-4">
              <div className="flex-shrink-0 rounded-full bg-field p-3">
                <UsersIcon className="h-8 w-8 text-link" aria-hidden />
              </div>
              <div className="min-w-0 flex-grow">
                <h3 className="text-lg font-bold text-ink transition-colors group-hover:text-link break-words">
                  {profile.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-sm text-ink" title={t(descriptionKey)}>
                  {t(descriptionKey)}
                </p>
                <span className="mt-3 inline-block rounded-full bg-line px-2 py-1 text-xs font-semibold capitalize text-ink">
                  {t(
                    profile.curatedData?.searchField === 'scanner'
                      ? 'uploaderHub:guide.scanner'
                      : `uploaderHub:categories.${category}`,
                  )}
                </span>
              </div>
            </div>
          </button>
          <button
            type="button"
            aria-pressed={isFavorite}
            onClick={handleFavoriteClick}
            className="touch-target-min inline-flex shrink-0 items-center justify-center self-start rounded-full p-2 text-soft transition-colors hover:text-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-board ia-focus-visible-enhanced"
            aria-label={
              isFavorite ? t('uploaderProfileCard:unfavorite') : t('uploaderProfileCard:favorite')
            }
          >
            <StarIcon className="h-5 w-5" filled={isFavorite} aria-hidden />
          </button>
        </div>
      </article>
    );
  },
);
