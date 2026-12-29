import type React from 'react';
import { Reels } from '@/components/ui/Reels';
import { useLanguage } from '@/hooks/useLanguage';

const WIDTH = { sm: 'w-6', md: 'w-9', lg: 'w-16' } as const;

/** Something loads, and nobody knows for how long. */
export const Spinner: React.FC<{ size?: keyof typeof WIDTH }> = ({ size = 'md' }) => {
  const { t } = useLanguage();
  return (
    <div role="status">
      <Reels className={WIDTH[size]} />
      <span className="sr-only">{t('common:loading')}</span>
    </div>
  );
};
