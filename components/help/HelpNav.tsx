import type React from 'react';
import { ShelfEntry } from '@/components/shelf/ShelfNav';
import { useLanguage } from '@/hooks/useLanguage';
import { HELP_TOPICS } from '@/utils/helpTopics';

interface HelpNavProps {
  active: string | null;
  onPick: (topic: string) => void;
}

export const HelpNav: React.FC<HelpNavProps> = ({ active, onPick }) => {
  const { t } = useLanguage();
  return (
    <nav aria-label={t('help:topicsLabel')}>
      <ul>
        {HELP_TOPICS.map(({ id, icon }) => (
          <ShelfEntry
            key={id}
            icon={icon}
            label={t(`help:topics.${id}`)}
            isActive={id === active}
            onClick={() => onPick(id)}
          />
        ))}
      </ul>
    </nav>
  );
};
