import { atom } from 'jotai';
import { selectAtom } from 'jotai/utils';
import type { AppSettings, Theme } from '@/types';
import { logger } from '@/utils/logger';
import { safeAtomWithStorage, safeJotaiSyncStorage } from './safeStorage';

export const STORAGE_KEYS = {
  settings: 'app-settings-v2',
  theme: 'app-theme',
  colorsAdopted: 'app-colors-adopted',
};

export const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash';

export const GEMINI_MODEL_PRESETS = [
  { id: 'gemini-3.8-flash', labelKey: 'settings:ai.geminiModels.flash' },
  { id: 'gemini-3.5-flash-lite', labelKey: 'settings:ai.geminiModels.flashLite' },
  { id: 'gemini-3.1-pro-preview', labelKey: 'settings:ai.geminiModels.pro' },
] as const;

/** Google publishes model IDs in lower case only, so user input is normalized before use. */
export const normalizeGeminiModelId = (value: string): string => value.trim().toLowerCase();

export const isValidGeminiModelId = (value: string): boolean =>
  /^[a-z0-9][a-z0-9._-]{1,80}$/.test(value);

/**
 * The model that is really used for a stored setting. Imported backups may hold any
 * JSON value here, so settings and requests must both resolve it through this function.
 */
export const resolveGeminiModel = (stored: unknown): string => {
  const modelId = typeof stored === 'string' ? normalizeGeminiModelId(stored) : '';
  return isValidGeminiModelId(modelId) ? modelId : DEFAULT_GEMINI_MODEL;
};

// --- Settings ---
export const defaultSettings: AppSettings = {
  // Search & Discovery
  resultsPerPage: 24,
  showExplorerHub: true,
  searchSort: 'relevance',
  rememberFilters: false,
  rememberSort: false,

  // Appearance
  layoutDensity: 'comfortable',
  disableAnimations: false,
  accentColor: 'petrol',

  // Content & Hubs
  defaultView: 'explore',
  defaultUploaderDetailTab: 'uploads',
  defaultDetailTabAll: 'description',
  openLinksInSameTab: false,
  autoplayMedia: false,

  // AI Features
  enableAiFeatures: true,
  autoArchiveAI: true,
  geminiModel: DEFAULT_GEMINI_MODEL,
  defaultAiTab: 'description',
  autoRunEntityExtraction: false,
  summaryTone: 'detailed',

  // Accessibility
  highContrastMode: false,
  underlineLinks: false,
  fontSize: 'base',
  scrollbarColor: '#3db5ac',
};

/**
 * Cyan was the default until the app got its own colors. Stored settings contain every
 * default, so the old one is replaced once; whoever picks cyan afterwards keeps it.
 */
export const adoptNewDefaultColors = (): void => {
  const stored = safeJotaiSyncStorage.getItem(STORAGE_KEYS.settings, null);
  if (localStorage.getItem(STORAGE_KEYS.colorsAdopted)) return;
  if (stored && typeof stored === 'object') {
    const { accentColor, scrollbarColor } = stored as Partial<AppSettings>;
    // Written without the safe storage, which hides errors: a full storage means trying again later.
    localStorage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify({
        ...stored,
        ...(accentColor === 'cyan' && { accentColor: defaultSettings.accentColor }),
        ...(scrollbarColor === '#22d3ee' && { scrollbarColor: defaultSettings.scrollbarColor }),
      }),
    );
  }
  localStorage.setItem(STORAGE_KEYS.colorsAdopted, 'true');
};

try {
  adoptNewDefaultColors();
} catch (error) {
  logger.warn('[Settings] Could not adopt the new default colors.', error);
}

export const settingsAtom = safeAtomWithStorage<AppSettings>(
  STORAGE_KEYS.settings,
  defaultSettings,
);

// Write-only atom to update a single setting
export const setSettingAtom = atom(
  null,
  (get, set, { key, value }: { key: keyof AppSettings; value: AppSettings[keyof AppSettings] }) => {
    const currentSettings = get(settingsAtom);
    const update = { ...currentSettings, [key]: value };
    if (
      ['aiProvider', 'geminiModel', 'openRouterModel'].includes(key) &&
      value !== currentSettings[key]
    ) {
      update.autoRunEntityExtraction = false;
    }
    set(settingsAtom, update);
  },
);

// Write-only atom to reset all settings
export const resetSettingsAtom = atom(null, (_get, set) => {
  set(settingsAtom, defaultSettings);
});

// --- Selected Atoms for Performance ---
// By using selectAtom, components will only re-render when the specific value they depend on changes.
/** The archive is asked for this many finds at once. An old backup may hold any number. */
export const resultsPerPageAtom = selectAtom(settingsAtom, ({ resultsPerPage }) =>
  Math.min(Math.max(Math.trunc(resultsPerPage) || defaultSettings.resultsPerPage, 1), 100),
);
export const showExplorerHubAtom = selectAtom(settingsAtom, (s) => s.showExplorerHub);
export const searchSortAtom = selectAtom(settingsAtom, (s) => s.searchSort ?? 'relevance');
export const rememberFiltersAtom = selectAtom(settingsAtom, (s) => s.rememberFilters);
export const rememberSortAtom = selectAtom(settingsAtom, (s) => s.rememberSort);

export const layoutDensityAtom = selectAtom(settingsAtom, (s) => s.layoutDensity);
export const disableAnimationsAtom = selectAtom(settingsAtom, (s) => s.disableAnimations);
export const accentColorAtom = selectAtom(settingsAtom, (s) => s.accentColor);

export const defaultViewAtom = selectAtom(settingsAtom, (s) => s.defaultView);
export const defaultUploaderDetailTabAtom = selectAtom(
  settingsAtom,
  (s) => s.defaultUploaderDetailTab,
);
export const defaultDetailTabAllAtom = selectAtom(settingsAtom, (s) => s.defaultDetailTabAll);
export const openLinksInSameTabAtom = selectAtom(
  settingsAtom,
  (s) => s.openLinksInSameTab ?? false,
);
export const autoplayMediaAtom = selectAtom(settingsAtom, (s) => s.autoplayMedia);

export const enableAiFeaturesAtom = selectAtom(settingsAtom, (s) => s.enableAiFeatures);
export const autoArchiveAIAtom = selectAtom(settingsAtom, (s) => s.autoArchiveAI);
export const geminiModelAtom = selectAtom(settingsAtom, (s) => resolveGeminiModel(s.geminiModel));
export const defaultAiTabAtom = selectAtom(settingsAtom, (s) => s.defaultAiTab);
export const autoRunEntityExtractionAtom = selectAtom(
  settingsAtom,
  (s) => s.autoRunEntityExtraction,
);
export const summaryToneAtom = selectAtom(settingsAtom, (s) => s.summaryTone);

export const highContrastModeAtom = selectAtom(settingsAtom, (s) => s.highContrastMode);
export const underlineLinksAtom = selectAtom(settingsAtom, (s) => s.underlineLinks);
export const fontSizeAtom = selectAtom(settingsAtom, (s) => s.fontSize);
export const scrollbarColorAtom = selectAtom(settingsAtom, (s) => s.scrollbarColor);

// --- Theme ---
export const themeAtom = safeAtomWithStorage<Theme>(STORAGE_KEYS.theme, 'system');

const systemThemeQuery = window.matchMedia('(prefers-color-scheme: dark)');
const systemThemeAtom = atom<'light' | 'dark'>(systemThemeQuery.matches ? 'dark' : 'light');
systemThemeAtom.onMount = (setAtom) => {
  const listener = () => setAtom(systemThemeQuery.matches ? 'dark' : 'light');
  systemThemeQuery.addEventListener('change', listener);
  return () => systemThemeQuery.removeEventListener('change', listener);
};

export const resolvedThemeAtom = atom<'light' | 'dark' | 'sepia'>((get) => {
  const theme = get(themeAtom);
  if (theme === 'system') return get(systemThemeAtom);
  if (theme === 'sepia') return 'sepia';
  return theme;
});
