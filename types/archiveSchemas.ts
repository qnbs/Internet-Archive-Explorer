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

const optionalStringOrStringArray = z.union([z.string(), z.array(z.string())]).optional();

/** Preserves valid string entries even when Archive.org returns a mixed/malformed language array. */
const optionalLanguageSchema = z.preprocess((val) => {
  if (typeof val === 'string') return val;
  if (Array.isArray(val)) {
    const valid = val.filter((entry): entry is string => typeof entry === 'string');
    return valid.length > 0 ? valid : undefined;
  }
  return undefined;
}, optionalStringOrStringArray.catch(undefined));

const optionalNumber = z.coerce.number().optional().catch(undefined);

/** Lenient on purpose: one odd entry would otherwise cost the whole list. */
export const archiveItemSummarySchema = z
  .object({
    identifier: z.string(),
    title: optionalStringOrStringArray,
    thumbnail: z.string().optional(),
    language: optionalLanguageSchema,
    creator: optionalStringOrStringArray,
    publicdate: z.string().optional(),
    year: z.coerce.string().optional(),
    mediatype: mediaTypeSchema.optional(),
    uploader: z.string().optional(),
    collection: optionalStringOrStringArray,
    subject: optionalStringOrStringArray.catch(undefined),
    'access-restricted-item': z.enum(['true', 'false']).optional().catch(undefined),
    downloads: optionalNumber,
    week: optionalNumber,
    avg_rating: optionalNumber,
    emulator: z.string().optional().catch(undefined),
    reviewdate: z.string().optional(),
    // One entry for each review of the find, see `utils/reviews.ts`.
    reviewer: optionalStringOrStringArray,
    reviewtitle: optionalStringOrStringArray,
    reviewbody: optionalStringOrStringArray,
  })
  .passthrough()
  .transform((doc) => ({ ...doc, title: [doc.title].flat()[0] ?? doc.identifier }));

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
    source: z.string(),
    format: z.string().optional().default(''),
    size: z.union([z.string(), z.number()]).optional(),
    length: z.union([z.string(), z.number()]).optional(),
    track: z.union([z.string(), z.number()]).optional(),
    title: z.string().optional(),
    height: z.union([z.string(), z.number()]).optional().catch(undefined),
    private: z
      .union([z.boolean(), z.enum(['true', 'false'])])
      .optional()
      .catch(undefined),
  })
  .passthrough();

export const archiveMetadataSchema = z
  .object({
    metadata: z
      .object({
        identifier: z.string(),
        title: z.string(),
        creator: optionalStringOrStringArray,
        uploader: z.string().optional(),
        publicdate: z.string(),
        mediatype: mediaTypeSchema,
        description: optionalStringOrStringArray,
        licenseurl: z.string().optional(),
        rights: z.string().optional().catch(undefined),
        emulator: z.string().optional().catch(undefined),
        year: z.coerce.string().optional(),
        date: z.string().optional(),
        language: optionalLanguageSchema,
        collection: z.union([z.string(), z.array(z.string())]).optional(),
        openlibrary_edition: optionalStringOrStringArray,
        'access-restricted-item': z.enum(['true', 'false']).optional(),
      })
      .passthrough(),
    files: z.preprocess(
      (val) => (val === null || val === undefined ? [] : val),
      z.array(archiveFileSchema),
    ),
    reviews: z.array(z.object({}).passthrough()).optional(),
    similars: z
      .record(
        z.string(),
        z.object({
          count: z.number(),
          items: z.array(archiveItemSummarySchema),
        }),
      )
      .optional(),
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
