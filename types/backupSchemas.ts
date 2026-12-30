import { z } from 'zod';
import { MOST_STORY_FINDS } from '@/utils/storyFinds';
import { MediaType } from './archive';
import { MAX_NAME_LENGTH, MAX_RESULT_LENGTH, MAX_TAG_LENGTH } from './library';
import { progressListSchema } from './progress';
import { readingPlacesSchema } from './readingPlace';

export const BACKUP_VERSION_V1 = 1;
export const BACKUP_VERSION_V2 = 2;
export const BACKUP_CURRENT_VERSION = BACKUP_VERSION_V2;

/** Maximum imported backup file size (5 MiB). */
export const MAX_BACKUP_FILE_BYTES = 5 * 1024 * 1024;

export const MAX_BACKUP_LIBRARY_ITEMS = 10_000;
export const MAX_BACKUP_WORKSETS = 500;
export const MAX_BACKUP_STRING_LENGTH = 50_000;
export const MAX_BACKUP_TAGS = 200;
export const MAX_BACKUP_COLLECTIONS = 500;

const forbiddenKey = (key: string): boolean =>
  key === '__proto__' || key === 'constructor' || key === 'prototype';

export const safeIdentifierSchema = z
  .string()
  .min(1)
  .max(256)
  .refine((id) => !forbiddenKey(id), { message: 'Invalid identifier key' })
  .refine(
    (id) =>
      !id.split('').some((ch) => {
        const code = ch.charCodeAt(0);
        return code >= 0 && code <= 31;
      }),
    { message: 'Invalid identifier characters' },
  );

const boundedString = (max = MAX_BACKUP_STRING_LENGTH) => z.string().max(max);

const backupLanguageSchema = z
  .unknown()
  .transform((value): string | string[] | undefined => {
    if (typeof value === 'string') {
      return value.length <= 2048 ? value : undefined;
    }
    if (Array.isArray(value)) {
      const valid = value
        .filter((entry): entry is string => typeof entry === 'string' && entry.length <= 512)
        .slice(0, 128);
      return valid.length > 0 ? valid : undefined;
    }
    return undefined;
  })
  .optional();

const archiveItemSummarySchema = z.object({
  identifier: safeIdentifierSchema,
  title: boundedString(2000),
  thumbnail: boundedString(2048).optional(),
  language: backupLanguageSchema,
  creator: z.union([boundedString(2000), z.array(boundedString(500))]).optional(),
  publicdate: boundedString(64),
  year: boundedString(16).optional(),
  mediatype: z.string().max(64),
  uploader: boundedString(256).optional(),
  'access-restricted-item': z.enum(['true', 'false']).optional(),
  downloads: z.number().finite().optional(),
  week: z.number().finite().optional(),
  avg_rating: z.number().finite().optional(),
  // Without it a restored game no longer starts in the Rec Room.
  emulator: boundedString(64).optional(),
});

/** Cut and not refused, like the names further down. */
const tagSchema = z.string().transform((tag) => tag.slice(0, MAX_TAG_LENGTH));

export const libraryItemSchema = archiveItemSummarySchema.extend({
  notes: boundedString(),
  tags: z.array(tagSchema).transform((tags) => [...new Set(tags)].slice(0, MAX_BACKUP_TAGS)),
  addedAt: z.number().finite(),
  notedAt: z.number().finite().optional(),
  bestResult: z
    .string()
    .transform((result) => result.slice(0, MAX_RESULT_LENGTH))
    .optional(),
  collections: z.array(boundedString(128)).max(MAX_BACKUP_COLLECTIONS),
});

export const worksetDocumentSchema = archiveItemSummarySchema.extend({
  notes: boundedString(),
  worksetId: boundedString(128),
});

export const worksetSchema = z.object({
  id: boundedString(128).refine((id) => !forbiddenKey(id)),
  name: boundedString(512),
  documents: z.array(worksetDocumentSchema).max(500),
});

// Backups can restore preferences, never credentials, endpoints or permission to send text.
const modelId = z
  .string()
  .min(1)
  .max(200)
  .regex(/^[a-zA-Z0-9._~:/-]*$/)
  .refine((value) => !/^sk-|^AIza/.test(value));
export const settingsSchema = z
  .object({
    resultsPerPage: z.number().int().positive().max(1000),
    showExplorerHub: z.boolean(),
    searchSort: z.enum(['relevance', 'popular', 'newest', 'oldest']),
    rememberFilters: z.boolean(),
    rememberSort: z.boolean(),
    layoutDensity: z.enum(['comfortable', 'compact']),
    disableAnimations: z.boolean(),
    accentColor: z.enum(['petrol', 'cyan', 'emerald', 'rose', 'violet']),
    defaultView: z.enum([
      'explore',
      'forYou',
      'library',
      'myArchive',
      'uploaderHub',
      'uploaderDetail',
      'books',
      'scriptorium',
      'movies',
      'audio',
      'image',
      'recroom',
      'settings',
      'help',
      'storyteller',
      'aiArchive',
      'webArchive',
    ]),
    defaultUploaderDetailTab: z.enum([
      'uploads',
      'collections',
      'favorites',
      'reviews',
      'posts',
      'webArchive',
    ]),
    defaultDetailTabAll: z.enum(['description', 'files', 'related']),
    openLinksInSameTab: z.boolean(),
    autoplayMedia: z.boolean(),
    enableAiFeatures: z.boolean(),
    autoArchiveAI: z.boolean(),
    aiProvider: modelId,
    openRouterModel: modelId,
    geminiModel: modelId,
    defaultAiTab: z.enum(['description', 'ai']),
    autoRunEntityExtraction: z.boolean().transform(() => false),
    summaryTone: z.enum(['simple', 'detailed', 'academic']),
    highContrastMode: z.boolean(),
    underlineLinks: z.boolean(),
    fontSize: z.enum(['sm', 'base', 'lg']),
    scrollbarColor: z.string().regex(/^#[0-9a-f]{6}$/i),
  })
  .partial();

function missingSelectedModel(fields: Record<string, unknown>, own: Set<string>) {
  const provider = fields.aiProvider ?? 'gemini';
  if (provider !== 'gemini' && provider !== 'openrouter') return false;
  const modelKey = provider === 'openrouter' ? 'openRouterModel' : 'geminiModel';
  return own.has(modelKey) && fields[modelKey] === undefined;
}

// A damaged optional preference should not prevent a library export.
export function exportPreferences(value: unknown) {
  if (!value || typeof value !== 'object') return {};
  const fields: Record<string, unknown> = {};
  const own = new Set(Object.keys(value));
  for (const [key, schema] of Object.entries(settingsSchema.shape)) {
    if (!own.has(key)) continue;
    const parsed = schema.safeParse(Reflect.get(value, key));
    if (parsed.success) fields[key] = parsed.data;
    else if (key === 'aiProvider') fields.aiProvider = 'unavailable';
  }
  if (missingSelectedModel(fields, own)) fields.aiProvider = 'unavailable';
  return fields;
}

export const backupSchemaV1 = z.object({
  version: z.literal(BACKUP_VERSION_V1),
  timestamp: boundedString(64).optional(),
  settings: settingsSchema.optional(),
  libraryItems: z.array(libraryItemSchema).max(MAX_BACKUP_LIBRARY_ITEMS).optional(),
  uploaderFavorites: z.array(safeIdentifierSchema).max(MAX_BACKUP_LIBRARY_ITEMS).optional(),
  scriptoriumWorksets: z.array(worksetSchema).max(MAX_BACKUP_WORKSETS).optional(),
  searchHistory: z.array(boundedString(512)).max(500).optional(),
});

/** Texts of the Storyteller. A damaged one is left out and does not prevent the backup. */
export const storyDraftSchema = boundedString();
/** One damaged find is left out and does not take the others with it. */
export const storyFindsSchema = z
  .array(z.unknown())
  .transform((finds) =>
    finds
      .flatMap((find) => archiveItemSummarySchema.safeParse(find).data ?? [])
      .slice(0, MOST_STORY_FINDS),
  );
export const storySchema = z.object({
  draft: boundedString(),
  text: boundedString(500_000),
  language: z.enum(['en', 'de']).optional().catch(undefined),
  finds: storyFindsSchema.optional().catch(undefined),
});

const shelfSchema = z.discriminatedUnion('type', [
  z.object({ type: z.enum(['all', 'notes', 'untagged']) }),
  z.object({ type: z.literal('collection'), id: boundedString(128) }),
  z.object({ type: z.literal('tag'), tag: tagSchema }),
  z.object({ type: z.literal('mediaType'), mediaType: z.enum(MediaType) }),
]);

/** Cut and not refused: one long name must not make the whole backup unreadable. */
const nameSchema = z.string().transform((name) => name.slice(0, MAX_NAME_LENGTH));

/** A search in the library that is kept under a name. */
export const savedSearchSchema = z.object({
  id: boundedString(128).refine((id) => !forbiddenKey(id)),
  name: nameSchema,
  shelf: shelfSchema,
  text: boundedString(MAX_NAME_LENGTH),
  language: boundedString(96).optional(),
});

export const backupSchemaV2 = backupSchemaV1.extend({
  version: z.literal(BACKUP_VERSION_V2),
  userCollections: z
    .array(
      z.object({
        id: boundedString(128).refine((id) => !forbiddenKey(id)),
        name: nameSchema,
        itemIdentifiers: z.array(safeIdentifierSchema).max(MAX_BACKUP_LIBRARY_ITEMS),
      }),
    )
    .optional(),
  aiArchive: z.array(z.record(z.string(), z.unknown())).max(2000).optional(),
  language: z.enum(['system', 'en', 'de']).optional(),
  // No limit to their number: the app sets none, and the size of the file is limited.
  savedSearches: z.array(savedSearchSchema).optional(),
  storyDraft: storyDraftSchema.optional(),
  story: storySchema.optional(),
  storyFinds: storyFindsSchema.optional().catch(undefined),
  progress: progressListSchema.optional(),
  readingPlaces: readingPlacesSchema.optional(),
});

export type ParsedBackupV2 = z.infer<typeof backupSchemaV2>;
export type ParsedBackupV1 = z.infer<typeof backupSchemaV1>;

export function getBackupJsonByteLength(jsonString: string): number {
  return new TextEncoder().encode(jsonString).byteLength;
}

export function parseBackupJson(jsonString: string): ParsedBackupV2 {
  if (getBackupJsonByteLength(jsonString) > MAX_BACKUP_FILE_BYTES) {
    throw new Error('Backup file is too large.');
  }

  let raw: unknown;
  try {
    raw = JSON.parse(jsonString) as unknown;
  } catch {
    throw new Error('Import failed: The file is not a valid JSON file.');
  }

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Invalid backup file. The file is not a valid Archive Explorer backup.');
  }

  const version = (raw as { version?: unknown }).version;
  if (version === BACKUP_VERSION_V2) {
    const parsed = backupSchemaV2.safeParse(raw);
    if (!parsed.success) {
      throw new Error('Invalid backup file. Data failed validation.');
    }
    return parsed.data;
  }

  if (version === BACKUP_VERSION_V1) {
    const parsed = backupSchemaV1.safeParse(raw);
    if (!parsed.success) {
      throw new Error('Invalid backup file. Data failed validation.');
    }
    return { ...parsed.data, version: BACKUP_VERSION_V2 };
  }

  throw new Error('Unsupported backup version.');
}
