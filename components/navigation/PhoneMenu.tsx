import type React from 'react';
import { useEffect, useRef } from 'react';
import { CloseIcon } from '@/components/Icons';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useLanguage } from '@/hooks/useLanguage';
import { SIDE_NAV_LAYOUT, useMediaQuery } from '@/hooks/useMediaQuery';
import { useModalFocusTrap } from '@/hooks/useModalFocusTrap';
import type { NavigationProps } from './AreaButton';
import { AreaMenu } from './AreaMenu';

/** Every area on one screen. Opens from the top bar of the phone. */
export const PhoneMenu: React.FC<NavigationProps & { onClose: () => void }> = ({
  onClose,
  activeView,
  onNavigate,
}) => {
  const { t } = useLanguage();
  const panelRef = useRef<HTMLDivElement>(null);
  useModalFocusTrap({ modalRef: panelRef, isOpen: true, onClose });

  // Turning the phone can bring up the side navigation. A hidden menu must not hold the focus.
  const hasSideNav = useMediaQuery(SIDE_NAV_LAYOUT);
  useEffect(() => {
    if (hasSideNav) onClose();
  }, [hasSideNav, onClose]);

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="phone-menu-title"
      className="fixed inset-0 z-40 flex flex-col bg-wall text-on-wall animate-fade-in motion-reduce:animate-none md:hidden"
    >
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 pl-4 pr-2">
        <h2 id="phone-menu-title" className="text-xl font-bold">
          {t('sideMenu:title')}
        </h2>
        <button
          type="button"
          onClick={onClose}
          data-autofocus
          aria-label={t('sideMenu:closeMenu')}
          className="flex h-11 w-11 items-center justify-center rounded-md hover:bg-wall-line focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-brand-bright"
        >
          <CloseIcon />
        </button>
      </div>
      <nav
        aria-label={t('sideMenu:mainLabel')}
        className="min-h-0 flex-1 overflow-y-auto px-2 pb-[calc(1rem+env(safe-area-inset-bottom))]"
      >
        <AreaMenu
          columns={2}
          activeView={activeView}
          onNavigate={(view) => {
            onNavigate(view);
            onClose();
          }}
        />
        <div className="mt-4 flex items-center justify-between gap-3 border-t-2 border-wall-line px-3 pt-4">
          <span>{t('header:appearance')}</span>
          <ThemeToggle
            showLabel
            className="border-on-wall-soft text-on-wall hover:bg-wall-line focus-visible:!outline-brand-bright"
          />
        </div>
      </nav>
    </div>
  );
};
