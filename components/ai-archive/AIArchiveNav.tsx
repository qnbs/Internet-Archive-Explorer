import { useAtom, useAtomValue } from 'jotai';
import type React from 'react';
import { ShelfEntry, ShelfGroup } from '@/components/shelf/ShelfNav';
import { useLanguage } from '@/hooks/useLanguage';
import { aiArchiveCountsAtom, aiArchiveFilterAtom } from '@/store/aiArchive';
import { type AIArchiveFilter, AIGenerationType } from '@/types';
import { ICON_OF_TYPE } from './entries';

export const LANGUAGE_NAMES = { en: 'English', de: 'Deutsch' } as const;

/** All shelves of the AI archive: kinds, languages and tags. */
export const AIArchiveNav: React.FC<{ onChosen?: () => void }> = ({ onChosen }) => {
  const { t } = useLanguage();
  const [filter, setFilter] = useAtom(aiArchiveFilterAtom);
  const { counts, allTags, availableLanguages } = useAtomValue(aiArchiveCountsAtom);

  const linkTo = (target: AIArchiveFilter) => ({
    isActive: JSON.stringify(filter) === JSON.stringify(target),
    onClick: () => {
      setFilter(target);
      onChosen?.();
    },
  });

  return (
    <nav aria-label={t('favorites:library.shelves')} className="space-y-4">
      <ul>
        <ShelfEntry
          icon="aiArchive"
          label={t('aiArchive:filters.all')}
          count={counts.all}
          {...linkTo({ type: 'all' })}
        />
        {Object.values(AIGenerationType)
          .filter((type) => counts.generations[type])
          .map((type) => (
            <ShelfEntry
              key={type}
              icon={ICON_OF_TYPE[type]}
              label={t(`aiArchive:types.${type}`)}
              count={counts.generations[type]}
              {...linkTo({ type: 'generation', generationType: type })}
            />
          ))}
      </ul>
      {availableLanguages.length > 1 && (
        <ShelfGroup title={t('aiArchive:filters.language')}>
          {availableLanguages.map((language) => (
            <ShelfEntry
              key={language}
              icon="story"
              label={LANGUAGE_NAMES[language]}
              count={counts.languages[language]}
              {...linkTo({ type: 'language', language })}
            />
          ))}
        </ShelfGroup>
      )}
      {allTags.length > 0 && (
        <ShelfGroup title={t('favorites:library.tags')}>
          {allTags.map((tag) => (
            <ShelfEntry
              key={tag}
              icon="save"
              label={tag}
              count={counts.tags[tag]}
              {...linkTo({ type: 'tag', tag })}
            />
          ))}
        </ShelfGroup>
      )}
    </nav>
  );
};
