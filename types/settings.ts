import type { View } from './app';
import type { SearchSort } from './search';
import type { UploaderTab } from './uploader';

export type Theme = 'light' | 'dark' | 'sepia' | 'system';
export type Language = 'en' | 'de';
export type LanguagePreference = Language | 'system';

export type AccentColor = 'petrol' | 'cyan' | 'emerald' | 'rose' | 'violet';

export interface AppSettings {
  resultsPerPage: number;
  showExplorerHub: boolean;
  searchSort: SearchSort;
  rememberFilters: boolean;
  rememberSort: boolean;

  layoutDensity: 'comfortable' | 'compact';
  disableAnimations: boolean;
  accentColor: AccentColor;

  defaultView: View;
  defaultUploaderDetailTab: UploaderTab;
  defaultDetailTabAll: 'description' | 'files' | 'related';
  openLinksInSameTab: boolean;
  autoplayMedia: boolean;

  enableAiFeatures: boolean;
  autoArchiveAI: boolean;
  aiProvider?: string;
  openRouterModel?: string;
  geminiModel: string;
  defaultAiTab: 'description' | 'ai';
  autoRunEntityExtraction: boolean;
  summaryTone: 'simple' | 'detailed' | 'academic';

  highContrastMode: boolean;
  underlineLinks: boolean;
  fontSize: 'sm' | 'base' | 'lg';
  scrollbarColor: string;
}
