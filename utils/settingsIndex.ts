import type { IconName } from '@/components/icons/iconPaths';
import type { SettingsSection } from '@/store/settingsNavigation';
import { matchesWords } from '@/utils/sourceGuide';

export const SECTIONS: readonly { id: SettingsSection; icon: IconName }[] = [
  { id: 'ui', icon: 'image' },
  { id: 'accessibility', icon: 'people' },
  { id: 'search', icon: 'search' },
  { id: 'content', icon: 'home' },
  { id: 'ai', icon: 'aiArchive' },
  { id: 'data', icon: 'box' },
];

/**
 * Every setting that the search can find. The texts of a setting are `settings:<section>.<id>` and
 * the same with `Desc`; `settings:words.<id>` holds other words that people may look for.
 */
const SETTINGS = {
  ui: ['theme', 'layoutDensity', 'accentColor', 'scrollbarColor', 'language'],
  accessibility: ['fontSize', 'highContrast', 'underlineLinks', 'disableAnimations'],
  search: ['resultsPerPage', 'searchSort', 'showExplorerHub', 'rememberFilters', 'rememberSort'],
  content: [
    'defaultView',
    'defaultDetailTabAll',
    'defaultUploaderDetailTab',
    'autoplayMedia',
    'openLinksInSameTab',
  ],
  ai: [
    'enableAiFeatures',
    'provider',
    'geminiKey',
    'geminiModel',
    'googleSignIn',
    'openRouter',
    'autoArchiveAI',
    'defaultAiTab',
    'autoRunEntityExtraction',
    'summaryTone',
  ],
  data: [
    'exportAll',
    'importAll',
    'cache',
    'installApp',
    'repair',
    'resetSettings',
    'clearLibrary',
    'clearScriptorium',
    'clearAiArchive',
    'clearHistory',
  ],
} as const satisfies Record<SettingsSection, readonly string[]>;

export type SettingId = (typeof SETTINGS)[SettingsSection][number];

export interface FoundSetting {
  id: SettingId;
  section: SettingsSection;
}

export const ALL_SETTINGS: readonly FoundSetting[] = SECTIONS.flatMap(({ id: section }) =>
  SETTINGS[section].map((id) => ({ id, section })),
);

export const sectionOf = (id: SettingId): SettingsSection =>
  ALL_SETTINGS.find((setting) => setting.id === id)?.section ?? 'ui';

/** Only shown while their provider is chosen. */
const PROVIDER_OF: Partial<Record<SettingId, string>> = {
  geminiKey: 'gemini',
  geminiModel: 'gemini',
  googleSignIn: 'gemini',
  openRouter: 'openrouter',
};

/** Matches the name, the explanation, the section and other words for each setting. */
export const findSettings = (
  query: string,
  provider: string,
  t: (key: string) => string,
): FoundSetting[] =>
  ALL_SETTINGS.filter(({ id, section }) => {
    if ((PROVIDER_OF[id] ?? provider) !== provider) return false;
    const text = `settings:${section}.${id}`;
    return matchesWords(query.trim(), [
      t(text),
      t(`${text}Desc`),
      t(`settings:sections.${section}`),
      t(`settings:words.${id}`),
    ]);
  });
