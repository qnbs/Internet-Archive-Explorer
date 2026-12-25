import type React from 'react';
import { BrandLogo } from '@/components/BrandLogo';
import { useLanguage } from '@/hooks/useLanguage';
import type { NavigationProps } from './AreaButton';
import { AreaMenu } from './AreaMenu';

/** The petrol wall at the side, from tablet width on. */
export const SideNav: React.FC<NavigationProps> = (navigation) => {
  const { t } = useLanguage();
  return (
    <nav
      aria-label={t('sideMenu:mainLabel')}
      className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-wall text-on-wall md:flex"
    >
      <button
        type="button"
        onClick={() => navigation.onNavigate('explore')}
        className="m-2 flex items-center gap-3 rounded-md p-2 text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-brand-bright"
      >
        <BrandLogo className="h-12 w-12 text-brand-bright" />
        <span className="font-title text-lg font-bold leading-tight">
          Archive
          <br />
          Explorer
        </span>
      </button>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        <AreaMenu columns={1} {...navigation} />
      </div>
    </nav>
  );
};
