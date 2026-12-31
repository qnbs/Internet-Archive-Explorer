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

/** To choose from. Texts with the same label, for example without a language, also say their file. */
export const useSubtitleOptions = (files: readonly SubtitleFile[]) => {
  const labels = files.map(useSubtitleLabel());
  return files.map(({ name }, index) => {
    const label = labels[index];
    const isOnlyOne = labels.indexOf(label) === labels.lastIndexOf(label);
    return { value: name, label: isOnlyOne ? label : `${label} (${name})` };
  });
};
