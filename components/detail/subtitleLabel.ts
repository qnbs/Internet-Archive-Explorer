import { useLanguage } from '@/hooks/useLanguage';
import { nameOfLanguage } from '@/utils/itemLanguages';
import type { SubtitleFile } from '@/utils/subtitles';

/** "German, created automatically", or as much of it as the name of the file says. */
export const useSubtitleLabel = () => {
  const { t, language } = useLanguage();
  return (file: SubtitleFile): string => {
    const name = file.language ? nameOfLanguage(file.language, language) : file.note;
    if (!file.isAutomatic) return name ?? t('modals:details.subtitlesPlain');
    return name
      ? t('modals:details.subtitlesAutomatic', { name })
      : t('modals:details.subtitlesOnlyAutomatic');
  };
};
