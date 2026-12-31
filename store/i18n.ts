import { atom, getDefaultStore } from 'jotai';
import { loadable, unwrap } from 'jotai/utils';
import type { Language, LanguagePreference } from '@/types';
import { fetchWithTimeout } from '@/utils/fetchWithTimeout';
import { logger } from '@/utils/logger';
import { safeAtomWithStorage } from './safeStorage';

export const STORAGE_KEYS = {
  language: 'app-language',
};

const SUPPORTED_LANGUAGES: ReadonlySet<Language> = new Set<Language>(['en', 'de']);

/**
 * Picks the first supported app language from the browser's language preferences.
 * Falls back to `'en'` when no preference matches or `navigator` is unavailable.
 */
export function detectBrowserLanguage(
  languages?: readonly string[],
  fallbackLanguage?: string,
): Language {
  const candidates: string[] = [];

  if (languages && languages.length > 0) {
    candidates.push(...languages);
  } else if (typeof navigator !== 'undefined') {
    if (Array.isArray(navigator.languages) && navigator.languages.length > 0) {
      candidates.push(...navigator.languages);
    }
    if (navigator.language) {
      candidates.push(navigator.language);
    }
  }

  if (fallbackLanguage) {
    candidates.push(fallbackLanguage);
  }

  for (const tag of candidates) {
    const primary = tag.trim().toLowerCase().split(/[-_]/)[0] as Language;
    if (SUPPORTED_LANGUAGES.has(primary)) {
      return primary;
    }
  }

  return 'en';
}

// --- Language & Translations ---
export const languagePreferenceAtom = safeAtomWithStorage<LanguagePreference>(
  STORAGE_KEYS.language,
  'system',
);

export const browserLanguageAtom = atom<Language>(detectBrowserLanguage());
browserLanguageAtom.onMount = (setAtom) => {
  const sync = () => setAtom(detectBrowserLanguage());
  sync();
  if (typeof window === 'undefined') return;
  window.addEventListener('languagechange', sync);
  return () => window.removeEventListener('languagechange', sync);
};

export const languageAtom = atom<Language, [LanguagePreference], void>(
  (get) => {
    const preference = get(languagePreferenceAtom);
    return preference === 'en' || preference === 'de' ? preference : get(browserLanguageAtom);
  },
  (_get, set, next) => {
    set(languagePreferenceAtom, next);
  },
);

const NAMESPACES = [
  'common',
  'header',
  'sideMenu',
  'explorer',
  'searchPopover',
  'itemCard',
  'recRoom',
  'audiothek',
  'favorites',
  'uploaderProfileCard',
  'uploaderDetail',
  'reviewCard',
  'modals',
  'aiTools',
  'myArchive',
  'uploaderHub',
  'aiArchive',
  'updateNotification',
  'installBanner',
  'downloads',
  'pwa',
];
/** Texts that only one area shows. They load together with it, see `loadAreaTexts`. */
type AreaNamespace =
  | 'commandPalette'
  | 'help'
  | 'sources'
  | 'publicDomain'
  | 'storyteller'
  | 'webArchive'
  | 'forYou'
  | 'imagesHub'
  | 'books'
  | 'settings'
  | 'uploaders'
  | 'gameCard'
  | 'readAloud'
  | 'recordingText'
  | 'pwaModal'
  | 'scriptorium'
  | 'videothek';
const openedAreas = new Set<AreaNamespace>();

type TranslationMap = Record<string, unknown>;
const translationsCache = new Map<Language, TranslationMap>();
const baseUrl = (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';

/** Keeps the texts of one version apart from those of the next, in every cache on the way. */
const TEXTS_VERSION = import.meta.env.VITE_TEXTS_VERSION
  ? `?v=${import.meta.env.VITE_TEXTS_VERSION}`
  : '';

const withBaseUrl = (path: string): string => `${baseUrl}${path}`;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const fetchTexts = async (namespace: string, language: Language): Promise<TranslationMap> => {
  const address = withBaseUrl(`locales/${language}/${namespace}.json${TEXTS_VERSION}`);
  const response = await fetchWithTimeout(address, {}, 10000);
  if (!response.ok) throw new Error(`Texts '${namespace}' failed with status ${response.status}.`);
  const texts = (await response.json()) as unknown;
  if (!isRecord(texts)) throw new Error(`Texts '${namespace}' are not a JSON object.`);
  return texts;
};

const fetchTextsOrEnglish = async (
  namespace: string,
  language: Language,
): Promise<[string, TranslationMap]> => {
  try {
    return [namespace, await fetchTexts(namespace, language)];
  } catch (error) {
    if (language === 'en') throw error;
    logger.warn(`Could not load '${namespace}' for '${language}', falling back to 'en'.`);
    return [namespace, await fetchTexts(namespace, 'en')];
  }
};

const findMissing = (lang: Language): string[] => {
  const loaded = translationsCache.get(lang) ?? {};
  return [...NAMESPACES, ...openedAreas].filter((namespace) => !(namespace in loaded));
};

/** Loads the texts of a language that are missing. Afterwards the app can show them at once. */
export const loadTranslations = async (lang: Language): Promise<TranslationMap> => {
  const results = await Promise.all(findMissing(lang).map((ns) => fetchTextsOrEnglish(ns, lang)));
  const combined = { ...translationsCache.get(lang), ...Object.fromEntries(results) };

  translationsCache.set(lang, combined);
  return combined;
};

/** Counts the areas that brought texts, so that the page notices. */
const areaTextsAtom = atom(0);

const languageTranslationsAtom = atom((get) => {
  get(areaTextsAtom);
  const lang = get(languageAtom);
  const loaded = translationsCache.get(lang);
  return loaded && findMissing(lang).length === 0 ? loaded : loadTranslations(lang);
});

/** Call it while the area loads, so that it never opens without its texts. */
export const loadAreaTexts = async (...namespaces: AreaNamespace[]): Promise<void> => {
  const store = getDefaultStore();
  const added = namespaces.filter((namespace) => !openedAreas.has(namespace));
  for (const namespace of added) openedAreas.add(namespace);
  try {
    await loadTranslations(store.get(languageAtom));
  } catch (error) {
    // Otherwise the next change of the language would fail with it.
    for (const namespace of added) openedAreas.delete(namespace);
    throw error;
  }
  store.set(areaTextsAtom, (count) => count + 1);
};

const requestedTranslationsAtom = loadable(languageTranslationsAtom);

/** The texts that were shown last. Without a connection another language may not load at all. */
let shownTranslations: { language: Language; texts: TranslationMap } | undefined;

const shownTranslationsAtom = unwrap(
  atom(async (get) => {
    try {
      const language = get(languageAtom);
      shownTranslations = { language, texts: await get(languageTranslationsAtom) };
    } catch {
      // `requestedTranslationsAtom` reports it if there is nothing to show instead.
    }
    return shownTranslations;
  }),
  (previous) => previous,
);

/** While another language loads, the texts before it stay, so that the page never goes empty. */
export const loadableTranslationsAtom = atom((get) => {
  const requested = get(requestedTranslationsAtom);
  const shown = get(shownTranslationsAtom);
  if (requested.state === 'hasData' || !shown) return requested;
  return { state: 'hasData' as const, data: shown.texts };
});

/** The language of the texts on the page. It differs from the chosen one while that one loads. */
export const textLanguageAtom = atom((get) => {
  const isRequested = get(requestedTranslationsAtom).state === 'hasData';
  return (!isRequested && get(shownTranslationsAtom)?.language) || get(languageAtom);
});
