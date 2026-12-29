import { getDefaultStore } from 'jotai';
import { v4 as uuidv4 } from 'uuid';
import { aiSelectionAtom } from '@/store/aiAccess';
import { autoArchiveAIAtom } from '@/store/settings';
import type {
  AIArchiveEntry,
  AIGenerationType,
  ExtractedEntities,
  Language,
  MagicOrganizeResult,
} from '@/types';

// This service is now the single source of truth for retrieving and persisting AI generations.
// It reads from and writes to the global `aiArchiveAtom` via arguments passed from components.

export function matchesRoute(entry: AIArchiveEntry) {
  const current = getDefaultStore().get(aiSelectionAtom);
  if (!current) return false;
  if (!entry.origin) return current.provider === 'gemini' && entry.type === 'dailyInsight';
  return current.model === entry.origin.model && current.provider === entry.origin.provider;
}

// --- Read operations (used as a cache) ---

/**
 * Finds a previously generated daily insight for the current day and language.
 * @param language The language of the insight.
 * @param archive The full AI archive array.
 * @returns The insight summary string, or null if not found.
 */
export const findArchivedDailyInsight = (
  language: Language,
  archive: AIArchiveEntry[],
): string | null => {
  const today = new Date().toDateString();
  const found = archive.find(
    (entry) =>
      entry.type === 'dailyInsight' &&
      matchesRoute(entry) &&
      entry.language === language &&
      new Date(entry.timestamp).toDateString() === today,
  );
  return (found?.content as string) || null;
};

interface AnalysisQuery {
  identifier: string;
  type: AIGenerationType;
  language: Language;
  options?: Record<string, unknown>;
  /** The question, for answers to one. */
  prompt?: string;
}

function matchingOptions(entry: AIArchiveEntry, options: AnalysisQuery['options']) {
  if (!options) return true;
  try {
    const recorded = JSON.parse(entry.prompt ?? '{}');
    return Object.entries(options).every(([key, value]) => recorded[key] === value);
  } catch {
    return false;
  }
}

const matchesRequest = (entry: AIArchiveEntry, { prompt, options }: AnalysisQuery) =>
  (prompt === undefined || entry.prompt === prompt) && matchingOptions(entry, options);

export function findArchivedItemAnalysis<T>(
  archive: AIArchiveEntry[],
  query: AnalysisQuery,
): T | null {
  const found = archive.find((entry) => {
    if (entry.language !== query.language || entry.type !== query.type) return false;
    if (entry.source?.identifier !== query.identifier) return false;
    return matchesRoute(entry) && matchesRequest(entry, query);
  });
  return (found?.content as T) || null;
}

// --- Write operations (archiving new generations) ---

/**
 * Creates and saves a new AIArchiveEntry to the global store via a setter function,
 * respecting the user's auto-archive setting.
 * @param data The data for the new archive entry.
 * @param addEntry The Jotai setter function for adding an entry.
 * @param autoArchive A boolean indicating if the user has auto-archiving enabled.
 */
export const archiveAIGeneration = (
  data: Omit<AIArchiveEntry, 'id' | 'timestamp' | 'tags' | 'userNotes'>,
  addEntry: (entry: AIArchiveEntry) => void,
  autoArchive: boolean,
): void => {
  if (!autoArchive || !getDefaultStore().get(autoArchiveAIAtom)) return;

  const newEntry: AIArchiveEntry = {
    ...data,
    id: uuidv4(),
    timestamp: Date.now(),
    tags: [data.type], // Auto-tag with the generation type
    userNotes: '',
  };

  if (data.source?.mediatype) {
    newEntry.tags.push(data.source.mediatype);
  }

  addContentTags(newEntry);
  newEntry.tags = [...new Set(newEntry.tags)];
  addEntry(newEntry);
};

function addContentTags(data: AIArchiveEntry) {
  if (typeof data.content !== 'object' || !data.content) return;
  // For entities, auto-add the first few entities as tags
  if (data.type === 'entities') {
    const entities = data.content as ExtractedEntities;
    const entityTags = [...entities.people, ...entities.organizations, ...entities.places]
      .slice(0, 3) // Take the first 3 prominent entities
      .map((e) => e.toLowerCase());
    data.tags.push(...entityTags);
  }

  // For Magic Organize, auto-add the suggested tags as entry tags
  if (data.type === 'magicOrganize') {
    const suggestions = data.content as MagicOrganizeResult;
    const suggestionTags = suggestions.tags.slice(0, 5).map((t) => t.toLowerCase());
    data.tags.push(...suggestionTags);
  }
}
