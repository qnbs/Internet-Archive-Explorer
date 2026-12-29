import { atom } from 'jotai';

export type SettingsSection = 'ui' | 'accessibility' | 'search' | 'content' | 'ai' | 'data';

/** One-shot focus target when navigating to Settings (e.g. from GeminiKeyPrompt). */
export const settingsFocusSectionAtom = atom<SettingsSection | null>(null);

/** The setting that was picked in the search. Its row comes into view and takes the focus. */
export const foundSettingAtom = atom<string | null>(null);
