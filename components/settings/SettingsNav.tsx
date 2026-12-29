import type React from 'react';
import { ShelfEntry } from '@/components/shelf/ShelfNav';
import { useLanguage } from '@/hooks/useLanguage';
import type { SettingsSection } from '@/store/settingsNavigation';
import { SECTIONS } from '@/utils/settingsIndex';

interface SettingsNavProps {
  active: SettingsSection | null;
  onPick: (section: SettingsSection) => void;
}

export const SettingsNav: React.FC<SettingsNavProps> = ({ active, onPick }) => {
  const { t } = useLanguage();
  return (
    <nav aria-label={t('settings:sectionsLabel')}>
      <ul>
        {SECTIONS.map(({ id, icon }) => (
          <ShelfEntry
            key={id}
            icon={icon}
            label={t(`settings:sections.${id}`)}
            isActive={id === active}
            onClick={() => onPick(id)}
          />
        ))}
      </ul>
    </nav>
  );
};
