import { useAtom, useAtomValue } from 'jotai';
import { useCallback, useEffect } from 'react';
import { languageAtom, loadableTranslationsAtom, textLanguageAtom } from '@/store/i18n';
import type { Language, LanguagePreference } from '@/types';
import { logger } from '@/utils/logger';

interface LanguageHook {
  language: Language;
  setLanguage: (update: LanguagePreference) => void;
  t: (key: string, replacements?: Record<string, string | number>) => string;
  isLoading: boolean;
}

const getNestedTranslation = (obj: Record<string, unknown>, path: string): string | undefined => {
  let current: unknown = obj;

  for (const key of path.split('.')) {
    if (typeof current !== 'object' || current === null || !(key in current)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[key];
  }

  return typeof current === 'string' ? current : undefined;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * For screen readers and hyphenation. Setting it again would make the browser check the styles of
 * the whole page, and every component with a text comes by here.
 */
const tellBrowser = (language: Language): void => {
  if (document.documentElement.lang !== language) document.documentElement.lang = language;
};

export const useLanguage = (): LanguageHook => {
  const [language, setLanguage] = useAtom(languageAtom);
  const loadableTranslations = useAtomValue(loadableTranslationsAtom);
  const textLanguage = useAtomValue(textLanguageAtom);

  useEffect(() => tellBrowser(textLanguage), [textLanguage]);

  const t = useCallback(
    (key: string, replacements?: Record<string, string | number>): string => {
      if (loadableTranslations.state === 'loading') return '';
      if (loadableTranslations.state === 'hasError') {
        logger.error('Translation loading failed:', loadableTranslations.error);
        return key;
      }

      const translations = loadableTranslations.data;
      const [namespace, ...pathParts] = key.split(':');
      const path = pathParts.join('.');

      if (!namespace || !path) {
        logger.warn(`Invalid translation key format: ${key}`);
        return key;
      }

      const namespaceTranslations = translations[namespace];
      if (!isRecord(namespaceTranslations)) {
        logger.warn(`Translation namespace not found: ${namespace}`);
        return path.split('.').pop() || key;
      }

      let template: string | undefined;

      if (replacements && typeof replacements.count === 'number') {
        const count = replacements.count;
        const pluralKey = `${path}_${count === 1 ? 'one' : 'other'}`;
        template = getNestedTranslation(namespaceTranslations, pluralKey);
      }

      if (template === undefined) {
        template = getNestedTranslation(namespaceTranslations, path);
      }

      if (template === undefined) {
        logger.warn(`Translation key not found: ${key}`);
        return path.split('.').pop() || key;
      }

      let result = String(template);
      if (replacements) {
        Object.entries(replacements).forEach(([placeholder, value]) => {
          const regex = new RegExp(`{{${placeholder}}}`, 'g');
          result = result.replace(regex, () => String(value));
        });
      }
      return result;
    },
    [loadableTranslations],
  );

  return {
    language,
    setLanguage,
    t,
    isLoading: loadableTranslations.state === 'loading',
  };
};
