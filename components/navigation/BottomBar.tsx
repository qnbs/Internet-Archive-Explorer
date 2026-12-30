import type React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { AreaButton, type NavigationProps } from './AreaButton';
import { BOTTOM_AREAS } from './areas';

/** The five most used areas, always in reach of the thumb. */
export const BottomBar: React.FC<NavigationProps> = (navigation) => {
  const { t } = useLanguage();
  return (
    <nav
      aria-label={t('sideMenu:quickLabel')}
      data-covers="bottom"
      className="fixed inset-x-0 bottom-0 z-20 flex h-[calc(4rem+env(safe-area-inset-bottom))] gap-0.5 bg-wall px-1.5 pb-[calc(0.25rem+env(safe-area-inset-bottom))] pt-1 md:hidden"
    >
      {BOTTOM_AREAS.map((area) => (
        <AreaButton key={area.view} area={area} layout="tab" {...navigation} />
      ))}
    </nav>
  );
};
