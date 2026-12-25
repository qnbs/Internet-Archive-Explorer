import type React from 'react';
import { useId } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { AreaButton, type NavigationProps } from './AreaButton';
import { AREA_GROUPS } from './areas';

/** All areas in groups: one column at the side of the desktop, two columns on the phone. */
export const AreaMenu: React.FC<NavigationProps & { columns: 1 | 2 }> = ({
  columns,
  ...navigation
}) => {
  const { t } = useLanguage();
  const titleId = useId();
  return (
    <div className={columns === 1 ? 'space-y-2' : 'space-y-4'}>
      {AREA_GROUPS.map(({ id, areas }) => (
        <div key={id}>
          {id !== 'start' && (
            <p
              id={`${titleId}-${id}`}
              className="mb-0.5 border-b-2 border-wall-line px-3 pb-1 pt-1 font-sans text-sm font-semibold text-on-wall-soft"
            >
              {t(`sideMenu:${id}`)}
            </p>
          )}
          <ul
            aria-labelledby={id === 'start' ? undefined : `${titleId}-${id}`}
            className={columns === 1 ? '' : 'grid grid-cols-2 gap-x-2 gap-y-1'}
          >
            {areas.map((area) => (
              <li key={area.view}>
                <AreaButton area={area} layout="row" {...navigation} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
};
