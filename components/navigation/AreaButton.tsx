import type React from 'react';
import { Icon } from '@/components/icons/Icon';
import { useLanguage } from '@/hooks/useLanguage';
import type { View } from '@/types';
import type { Area } from './areas';

export interface NavigationProps {
  activeView: View;
  onNavigate: (view: View) => void;
}

const FOCUS =
  'focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-2 focus-visible:outline-brand-bright';
const CURRENT = 'bg-label font-bold text-label-ink shadow-[inset_0_-4px_0_rgb(var(--stripe))]';
const OTHER = 'text-on-wall hover:bg-wall-line';

const LAYOUT = {
  // A mouse gets a denser menu on wide screens, fingers keep 44 px, also on a phone held sideways.
  row: 'min-h-11 w-full gap-3 px-3 md:[@media(pointer:fine)]:min-h-10',
  // As wide as its name needs: five equal parts cut the longest ones on phones up to 360 px.
  tab: 'min-w-0 flex-auto flex-col justify-center gap-0.5 px-1 pb-1.5 pt-1 text-[13px] leading-tight',
};

/** An area in the menu (`row`) or in the bar at the bottom (`tab`). */
export const AreaButton: React.FC<
  NavigationProps & { area: Area; layout: keyof typeof LAYOUT }
> = ({ area, layout, activeView, onNavigate }) => {
  const { t } = useLanguage();
  const isCurrent = activeView === area.view;
  const label = layout === 'tab' ? `sideMenu:short.${area.label}` : `sideMenu:${area.label}`;
  return (
    <button
      type="button"
      onClick={() => onNavigate(area.view)}
      aria-current={isCurrent ? 'page' : undefined}
      className={`flex items-center rounded-md text-left transition-colors duration-150 ${LAYOUT[layout]} ${isCurrent ? CURRENT : OTHER} ${FOCUS}`}
    >
      <Icon name={area.icon} />
      <span className="max-w-full truncate">{t(label)}</span>
    </button>
  );
};
