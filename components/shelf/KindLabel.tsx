import type React from 'react';
import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/iconPaths';
import { useLanguage } from '@/hooks/useLanguage';
import type { FindKind } from './finds';

export const KIND_ICONS: Readonly<Record<FindKind, IconName>> = {
  film: 'film',
  audio: 'audio',
  book: 'books',
  image: 'image',
  game: 'game',
  web: 'web',
  collection: 'crate',
};

/** The label strip that hangs from the edge of the shelf, below the cover and never on it. */
export const KindLabel: React.FC<{ kind: FindKind }> = ({ kind }) => {
  const { t } = useLanguage();
  return (
    <span className="inline-flex items-center gap-1.5 rounded-b-[3px] bg-label px-2 pb-1.5 pt-1 text-[13px] font-semibold leading-none text-label-ink shadow-[inset_0_-3px_0_rgb(var(--stripe))]">
      <Icon name={KIND_ICONS[kind]} className="h-4 w-4" />
      {t(`itemCard:kinds.${kind}`)}
    </span>
  );
};
