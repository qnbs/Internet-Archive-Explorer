import { useCallback, useMemo } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { matchesWords, SOURCES, type Source } from '@/utils/sourceGuide';

/** The collections of the directory that match a search, and how they are called here. */
export const useSources = (query: string) => {
  const { t } = useLanguage();
  const titleOf = useCallback(
    ({ title, titleKey }: Source) => (titleKey ? t(titleKey) : title),
    [t],
  );
  const found = useMemo(
    () =>
      SOURCES.filter((entry) =>
        matchesWords(query, [
          titleOf(entry),
          entry.title,
          entry.alias ?? '',
          entry.id,
          t(`uploaderHub:guide.${entry.media}`),
          t(`sources:tips.${entry.id}`),
        ]),
      ),
    [query, t, titleOf],
  );
  return { found, titleOf };
};
