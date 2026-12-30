import type React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import type { ArchiveItemSummary } from '@/types';
import { difficultiesOf } from '@/utils/difficultMaterial';

/** A few words to go with a find about war, propaganda or racism. */
export const ContextNote: React.FC<Pick<ArchiveItemSummary, 'creator' | 'subject'>> = (find) => {
  const { t } = useLanguage();
  const difficulties = difficultiesOf(find);
  if (difficulties.length === 0) return null;
  return (
    <div className="space-y-2 rounded-md border border-edge border-l-4 border-l-stripe bg-raised p-3 text-ink">
      <h3 className="font-bold">{t('modals:context.title')}</h3>
      {difficulties.map((difficulty) => (
        <p key={difficulty} className="max-w-[66ch]">
          {t(`modals:context.${difficulty}`)}
        </p>
      ))}
    </div>
  );
};
