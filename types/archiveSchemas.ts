/**
 * Zod runtime schemas for Internet Archive API and Gemini JSON payloads.
 * Keeps types aligned with `types.ts` while validating at the network boundary.
 */
import { z } from 'zod';

/** i18n keys (namespace:key) for thrown service errors — use with `t()` in UI */
export const SERVICE_I18N = {
  archive: {
    validationFailed: 'common:serviceErrors.archiveValidation',
    invalidJson: 'common:serviceErrors.archiveInvalidJson',
    network: 'common:serviceErrors.archiveNetwork',
    busy: 'common:serviceErrors.archiveBusy',
    missing: 'common:serviceErrors.archiveMissing',
    locked: 'common:serviceErrors.archiveLocked',
    unavailable: 'common:serviceErrors.archiveUnavailable',
    noText: 'common:serviceErrors.archiveNoText',
  },
} as const;

const mediaTypeValues = [
  'audio',
  'movies',
  'texts',
  'image',
  'software',
  'collection',
  'data',
  'web',
] as const;

/** Live concerts have a type of their own. They are audio, and an unknown type must not hide a find. */
export const mediaTypeSchema = z.preprocess(
  (type) => (type === 'etree' ? 'audio' : type),
  z.enum(mediaTypeValues).catch('data'),
);

/**
 * Whoever uploads a find writes its metadata by hand. So every field can be missing, a list or a
 * number. None of that may hide a find.
 */
const isText = (value: unknown): value is string | number =>
  typeof value === 'string' || typeof value === 'number';

/** One text. The first one, if there are several. */
const optionalText = z.preprocess((value) => {
  const text = [value].flat().find(isText);
  return text === undefined ? undefined : String(text);
}, z.string().optional());

const optionalList = z.union([z.string(), z.array(z.string())]).optional();

/** One text or several, as the find has them, without entries that are no text. */
const optionalTexts = z.preprocess((value) => {
  if (!Array.isArray(value)) return isText(value) ? String(value) : undefined;
  const texts = value.filter(isText).map(String);
  return texts.length > 0 ? texts : undefined;
}, optionalList);

/** A number is no language, whatever stands next to it. */
const optionalLanguages = z.preprocess((value) => {
  if (Array.isArray(value)) return value.filter((entry) => typeof entry !== 'number');
  return typeof value === 'number' ? undefined : value;
}, optionalTexts);

/** The lists about reviews belong together by position, so an odd entry leaves a gap. */
const textsInOrder = z.preprocess((value) => {
  const textOf = (entry: unknown) => (isText(entry) ? String(entry) : '');
  return Array.isArray(value) ? value.map(textOf) : textOf(value) || undefined;
}, optionalList);

/** Every find needs a name, also one whose title is missing or only spaces. */
const withTitle = <T extends { identifier: string; title?: string }>(find: T) => ({
  ...find,
  title: find.title?.trim() || find.identifier,
});

/** Whether a find or a file is locked. One "true" is enough, however it is written. */
const optionalLock = z.preprocess((value) => {
  const answers = [value].flat().map(String);
  return ['true', 'false'].find((answer) => answers.includes(answer));
}, z.enum(['true', 'false']).optional());

const optionalNumber = z.coerce.number().optional().catch(undefined);

/** Lenient on purpose: one odd entry would otherwise cost the whole list. */
export const archiveItemSummarySchema = z
  .object({
    identifier: z.string(),
    title: optionalText,
    thumbnail: optionalText,
    language: optionalLanguages,
    creator: optionalTexts,
    publicdate: optionalText,
    year: optionalText,
    mediatype: mediaTypeSchema.optional(),
    uploader: optionalText,
    collection: optionalTexts,
    subject: optionalTexts,
    'access-restricted-item': optionalLock,
    downloads: optionalNumber,
    week: optionalNumber,
    avg_rating: optionalNumber,
    emulator: optionalText,
    reviewdate: optionalText,
    // One entry for each review of the find, see `utils/reviews.ts`.
    reviewer: textsInOrder,
    reviewtitle: textsInOrder,
    reviewbody: textsInOrder,
  })
  .passthrough()
  .transform(withTitle);

export const archiveSearchResponseSchema = z.object({
  response: z.object({
    numFound: z.coerce.number(),
    start: z.coerce.number(),
    docs: z.array(archiveItemSummarySchema),
  }),
});

/** Uploads of one account, from the service behind the profile pages of archive.org. */
export const accountUploadsSchema = z.object({
  response: z.object({
    body: z.object({
      page_elements: z.object({
        uploads: z.object({
          hits: z.object({
            total: z.coerce.number(),
            hits: z.array(z.object({ fields: archiveItemSummarySchema })),
          }),
          aggregations: z
            .object({
              mediatype: z.object({
                buckets: z.array(z.object({ key: z.string(), doc_count: z.number() })),
              }),
            })
            .optional()
            .catch(undefined),
        }),
      }),
      account_extra_info: z.object({
        account_details: z.object({
          screenname: z.string(),
          user_item_identifier: z.string(),
          user_since: z.string().optional().catch(undefined),
        }),
      }),
    }),
  }),
});

export const archiveFileSchema = z
  .object({
    name: z.string(),
    source: optionalText.transform((source) => source ?? ''),
    format: optionalText.transform((format) => format ?? ''),
    size: optionalText,
    length: optionalText,
    track: optionalText,
    title: optionalText,
    original: optionalText,
    height: optionalText,
    private: optionalLock,
  })
  .passthrough();

export const archiveMetadataSchema = z
  .object({
    metadata: z
      .object({
        identifier: z.string(),
        title: optionalText,
        creator: optionalTexts,
        uploader: optionalText,
        publicdate: optionalText.transform((date) => date ?? ''),
        mediatype: mediaTypeSchema,
        description: optionalTexts,
        licenseurl: optionalText,
        rights: optionalText,
        emulator: optionalText,
        year: optionalText,
        date: optionalText,
        language: optionalLanguages,
        collection: optionalTexts,
        subject: optionalTexts,
        openlibrary_edition: optionalTexts,
        'access-restricted-item': optionalLock,
      })
      .passthrough()
      .transform(withTitle),
    files: z.preprocess(
      (files) =>
        Array.isArray(files) ? files.filter((file) => typeof file?.name === 'string') : [],
      z.array(archiveFileSchema),
    ),
    reviews: z.array(z.object({}).passthrough()).optional().catch(undefined),
    similars: z
      .record(
        z.string(),
        z.object({
          count: z.number(),
          items: z.array(archiveItemSummarySchema),
        }),
      )
      .optional()
      .catch(undefined),
  })
  .passthrough();

/** CDX API returns a header row plus data rows */
export const closestSnapshotSchema = z.object({
  archived_snapshots: z.object({
    closest: z.object({ timestamp: z.string().regex(/^\d{14}$/) }).optional(),
  }),
});

export const extractedEntitiesSchema = z.object({
  people: z.array(z.string()),
  places: z.array(z.string()),
  organizations: z.array(z.string()),
  dates: z.array(z.string()),
});

export const imageAnalysisResultSchema = z.object({
  description: z.string().min(1),
  tags: z.array(z.string()),
});

export const magicOrganizeResultSchema = z.object({
  tags: z.array(z.string()),
  collections: z.array(z.string()),
});

export const gameRecommendationsSchema = z.object({
  recommendations: z.array(z.string()),
});

export type ValidatedArchiveItemSummary = z.infer<typeof archiveItemSummarySchema>;
export type ValidatedArchiveSearchResponse = z.infer<typeof archiveSearchResponseSchema>;
export type ValidatedArchiveMetadata = z.infer<typeof archiveMetadataSchema>;
export type ValidatedArchiveFile = z.infer<typeof archiveFileSchema>;
export type ValidatedExtractedEntities = z.infer<typeof extractedEntitiesSchema>;
export type ValidatedImageAnalysisResult = z.infer<typeof imageAnalysisResultSchema>;
export type ValidatedMagicOrganizeResult = z.infer<typeof magicOrganizeResultSchema>;
