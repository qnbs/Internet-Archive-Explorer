import { useAtomValue, useSetAtom } from 'jotai';
import { Star } from 'lucide-react';
import type React from 'react';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import {
  addUploaderFavoriteAtom,
  removeUploaderFavoriteAtom,
  uploaderFavoriteSetAtom,
} from '@/store/favorites';
import type { Profile } from '@/types';
import { currentIdentifier } from '@/utils/profileUtils';

const ICON_ONLY =
  'relative flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-soft hover:text-ink focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-2 focus-visible:outline-board';

interface FollowButtonProps {
  profile: Profile;
  /** In a list the star has to do. */
  isIconOnly?: boolean;
}

export const FollowButton: React.FC<FollowButtonProps> = ({ profile, isIconOnly }) => {
  const { t } = useLanguage();
  const { addToast } = useToast();
  const identifier = currentIdentifier(profile.searchIdentifier);
  const isFollowing = useAtomValue(uploaderFavoriteSetAtom).has(identifier);
  const follow = useSetAtom(addUploaderFavoriteAtom);
  const unfollow = useSetAtom(removeUploaderFavoriteAtom);

  const toggle = () => {
    if (isFollowing) {
      unfollow(identifier);
      addToast(t('favorites:uploaderRemoved'), 'info');
      return;
    }
    follow(identifier);
    addToast(t('favorites:uploaderAdded'), 'success');
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={isFollowing}
      aria-label={
        isIconOnly ? t('uploaderProfileCard:followName', { name: profile.name }) : undefined
      }
      className={isIconOnly ? ICON_ONLY : SECONDARY_ACTION}
    >
      <Star
        className={`h-5 w-5 ${isFollowing ? 'fill-current text-board' : ''}`}
        strokeWidth={2}
        aria-hidden
      />
      {!isIconOnly && t(`uploaderProfileCard:${isFollowing ? 'following' : 'follow'}`)}
    </button>
  );
};
