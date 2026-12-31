import { getDefaultStore } from 'jotai';
import type { z } from 'zod';
import { disconnect as disconnectOpenRouter } from '@/services/ai/openrouter/connection';
import { discardOpenRouterAttempt } from '@/services/ai/openrouter/signIn';
import { STORAGE_KEY as AI_ARCHIVE_KEY } from '@/store/aiArchive';
import { STORAGE_KEYS as FAVORITES_KEYS } from '@/store/favorites';
import { STORAGE_KEYS as I18N_KEYS } from '@/store/i18n';
import { readPersistedRaw, writePersistedRaw } from '@/store/persistStorage';
import { STORAGE_KEY as PROGRESS_KEY } from '@/store/progress';
import { STORAGE_KEY as READING_PLACES_KEY } from '@/store/readingPlaces';
import { STORAGE_KEY as SCRIPTORIUM_KEY } from '@/store/scriptorium';
import { STORAGE_KEYS as SEARCH_KEYS } from '@/store/search';
import { defaultSettings, STORAGE_KEYS as SETTINGS_KEYS, settingsAtom } from '@/store/settings';
import { STORAGE_KEYS as STORY_KEYS } from '@/store/storyteller';
import type { AppSettings, LibraryItem } from '@/types';
import {
  BACKUP_CURRENT_VERSION,
  exportPreferences,
  type ParsedBackupV2,
  parseBackupJson,
  savedSearchSchema,
  storyDraftSchema,
  storyFindsSchema,
  storySchema,
} from '@/types/backupSchemas';
import { progressListSchema } from '@/types/progress';
import { readingPlacesSchema } from '@/types/readingPlace';
import { logger } from '@/utils/logger';

const MANAGED_STORAGE_KEYS = [
  SETTINGS_KEYS.settings,
  FAVORITES_KEYS.libraryItems,
  FAVORITES_KEYS.uploaderFavorites,
  FAVORITES_KEYS.userCollections,
  FAVORITES_KEYS.savedSearches,
  SCRIPTORIUM_KEY,
  SEARCH_KEYS.searchHistory,
  AI_ARCHIVE_KEY,
  I18N_KEYS.language,
  STORY_KEYS.draft,
  STORY_KEYS.story,
  STORY_KEYS.finds,
  PROGRESS_KEY,
  READING_PLACES_KEY,
] as const;

const snapshotManagedStorage = (): Record<string, string | null> => {
  const snap: Record<string, string | null> = {};
  for (const key of MANAGED_STORAGE_KEYS) {
    snap[key] = readPersistedRaw(key);
  }
  return snap;
};

const restoreSnapshot = (snap: Record<string, string | null>): void => {
  for (const key of MANAGED_STORAGE_KEYS) {
    try {
      writePersistedRaw(key, snap[key] ?? null);
    } catch (restoreError) {
      logger.warn(`Import rollback: failed to restore storage key "${key}"`, restoreError);
    }
  }
};

const libraryArrayToRecord = (items: LibraryItem[]): Record<string, LibraryItem> => {
  const record = Object.create(null) as Record<string, LibraryItem>;
  for (const item of items) {
    record[item.identifier] = item;
  }
  return record;
};

function readPreferences() {
  const raw = readPersistedRaw(SETTINGS_KEYS.settings);
  if (raw === null) return null;
  try {
    const value = JSON.parse(raw);
    if (value && Object.getPrototypeOf(value) === Object.prototype) return value;
  } catch {
    // Corrupt local preferences must not block restoring or exporting the library.
  }
  return {
    ...defaultSettings,
    enableAiFeatures: false,
    autoRunEntityExtraction: false,
    aiProvider: 'unavailable',
  };
}

function restorePreferences(data: ParsedBackupV2): Record<string, unknown> | null {
  const settings = data.settings ?? readPreferences();
  if (settings === null) return null;
  const restored = data.settings ?? { ...settings, autoRunEntityExtraction: false };
  writePersistedRaw(SETTINGS_KEYS.settings, JSON.stringify(restored));
  return restored as Record<string, unknown>;
}
const commitBackup = (data: ParsedBackupV2): Record<string, unknown> | null => {
  const restoredSettings = restorePreferences(data);
  if (Array.isArray(data.libraryItems)) {
    writePersistedRaw(
      FAVORITES_KEYS.libraryItems,
      JSON.stringify(libraryArrayToRecord(data.libraryItems as LibraryItem[])),
    );
  }

  const values = [
    [FAVORITES_KEYS.uploaderFavorites, data.uploaderFavorites],
    [FAVORITES_KEYS.userCollections, data.userCollections],
    [FAVORITES_KEYS.savedSearches, data.savedSearches],
    [SCRIPTORIUM_KEY, data.scriptoriumWorksets],
    [SEARCH_KEYS.searchHistory, data.searchHistory],
    [AI_ARCHIVE_KEY, data.aiArchive],
    [STORY_KEYS.draft, data.storyDraft],
    [STORY_KEYS.story, data.story],
    [STORY_KEYS.finds, data.storyFinds],
    [PROGRESS_KEY, data.progress],
    [READING_PLACES_KEY, data.readingPlaces],
  ] as const;
  for (const [key, value] of values) {
    if (value !== undefined) writePersistedRaw(key, JSON.stringify(value));
  }

  if (data.language) {
    writePersistedRaw(I18N_KEYS.language, JSON.stringify(data.language));
  }
  return restoredSettings;
};

const EXPORTABLE_LANGUAGES = new Set(['en', 'de', 'system']);

function readStoredLanguage(): string | undefined {
  const raw = readPersistedRaw(I18N_KEYS.language);
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === 'string' && EXPORTABLE_LANGUAGES.has(parsed)) return parsed;
  } catch {
    if (EXPORTABLE_LANGUAGES.has(raw)) return raw;
  }
  return undefined;
}

function readList(key: string) {
  return JSON.parse(readPersistedRaw(key) || '[]');
}

/** What the schema does not accept is left out, so that it cannot spoil the whole backup. */
function readValid<Value>(key: string, schema: z.ZodType<Value>): Value | undefined {
  try {
    return schema.safeParse(JSON.parse(readPersistedRaw(key) ?? 'null')).data;
  } catch {
    return undefined;
  }
}

/**
 * Gathers managed user data from persistent storage for export (no session secrets).
 */
export const exportAllData = (): string => {
  const data: Record<string, unknown> = {
    version: BACKUP_CURRENT_VERSION,
    timestamp: new Date().toISOString(),
  };

  try {
    data.settings = exportPreferences(readPreferences());
    data.libraryItems = Object.values(
      JSON.parse(readPersistedRaw(FAVORITES_KEYS.libraryItems) || '{}') as Record<
        string,
        LibraryItem
      >,
    );
    data.uploaderFavorites = readList(FAVORITES_KEYS.uploaderFavorites);
    data.userCollections = readList(FAVORITES_KEYS.userCollections);
    data.savedSearches = readList(FAVORITES_KEYS.savedSearches).filter(
      (search: unknown) => savedSearchSchema.safeParse(search).success,
    );
    data.scriptoriumWorksets = readList(SCRIPTORIUM_KEY);
    data.searchHistory = readList(SEARCH_KEYS.searchHistory);
    data.aiArchive = readList(AI_ARCHIVE_KEY);
    data.storyDraft = readValid(STORY_KEYS.draft, storyDraftSchema);
    data.story = readValid(STORY_KEYS.story, storySchema);
    data.storyFinds = readValid(STORY_KEYS.finds, storyFindsSchema);
    data.progress = readValid(PROGRESS_KEY, progressListSchema);
    data.readingPlaces = readValid(READING_PLACES_KEY, readingPlacesSchema);
    const lang = readStoredLanguage();
    if (lang) {
      data.language = lang;
    }

    return JSON.stringify(data, null, 2);
  } catch (error) {
    logger.error('Error exporting data:', error);
    throw new Error('Failed to export data. Check console for details.');
  }
};

/**
 * Validates backup JSON, then commits atomically with snapshot rollback on failure.
 */
export const importData = (jsonString: string): void => {
  const parsed = parseBackupJson(jsonString);
  const snapshot = snapshotManagedStorage();

  let restoredSettings: Record<string, unknown> | null;
  try {
    restoredSettings = commitBackup(parsed);
  } catch (error) {
    try {
      restoreSnapshot(snapshot);
    } catch (restoreError) {
      logger.error('Import rollback failed after commit error:', restoreError);
    }
    logger.error('Error importing data:', error);
    throw error instanceof Error ? error : new Error('An unknown error occurred during import.');
  }

  // Sync in-memory settings, abort in-flight AI work, and drop ephemeral OpenRouter state
  // so stale async results or pre-restore settings cannot act before the page reloads.
  if (restoredSettings !== null) {
    getDefaultStore().set(settingsAtom, restoredSettings as unknown as AppSettings);
  }
  disconnectOpenRouter();
  discardOpenRouterAttempt();
};
