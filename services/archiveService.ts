import { getDefaultStore } from 'jotai';
import { z } from 'zod';
import { metadataCache } from '@/services/cacheService';
import { lastCacheAgeAtom } from '@/store/cacheAge';
import type { AccountUploads, ArchiveMetadata, ArchiveSearchResponse, MediaType } from '@/types';
import {
  accountUploadsSchema,
  archiveMetadataSchema,
  archiveSearchResponseSchema,
  closestSnapshotSchema,
  SERVICE_I18N,
} from '@/types/archiveSchemas';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';
import { findPlainTextFile } from '@/utils/bookAvailability';
import { decodeText } from '@/utils/decodeText';
import { delay, fetchWithRetry } from '@/utils/fetchWithRetry';
import { languageVariants } from '@/utils/itemLanguages';
import { logger } from '@/utils/logger';
import { withArchiveOrgConcurrency } from '@/utils/requestQueue';
import { pickReviewBy } from '@/utils/reviews';
import { toWebVtt } from '@/utils/subtitles';
import { SW_CACHE_TIME_HEADER } from '@/utils/swCacheHeaders';

const jotaiStore = getDefaultStore();

const API_BASE_URL = 'https://archive.org';

/** Every address of the archive is built here. */
const archiveUrl = (path: string, params?: URLSearchParams): string =>
  `${API_BASE_URL}/${path}${params ? `?${params}` : ''}`;

const SEARCH_PAGE_SIZE = 24;
/** Slightly above service worker `API_NETWORK_TIMEOUT_MS` so the client does not abort first */
const REQUEST_TIMEOUT_MS = 32000;

export type ArchiveRequestOptions = {
  signal?: AbortSignal;
  forceRefresh?: boolean;
};
const VALIDATION_MAX_ATTEMPTS = 3;
const VALIDATION_BACKOFF_MS = 400;

const recordCacheAge = (response: Response): void => {
  const cacheTime = response.headers.get(SW_CACHE_TIME_HEADER);
  jotaiStore.set(lastCacheAgeAtom, cacheTime ? Number(cacheTime) : null);
};

export class ArchiveServiceError extends Error {
  readonly statusCode?: number;
  readonly i18nKey?: string;
  /** What the archive answered to a request it did not accept. */
  readonly answer?: string;
  constructor(message: string, statusCode?: number, i18nKey?: string, answer?: string) {
    super(message);
    this.name = 'ArchiveServiceError';
    this.statusCode = statusCode;
    this.i18nKey = i18nKey;
    this.answer = answer;
  }
}

const keyOfStatus = (status: number): string | undefined => {
  const { busy, missing, locked, unavailable } = SERVICE_I18N.archive;
  if (status >= 500) return unavailable;
  return { 401: locked, 403: locked, 404: missing, 429: busy }[status];
};

const handleFetchError = (error: unknown, context: string): never => {
  if (error instanceof ArchiveServiceError) {
    throw error;
  }

  if (error instanceof DOMException && error.name === 'AbortError') {
    throw error;
  }

  if (error instanceof TypeError) {
    throw new ArchiveServiceError(
      'A network error occurred. Please check your internet connection and try again.',
      undefined,
      SERVICE_I18N.archive.network,
    );
  }

  throw new ArchiveServiceError(
    `Could not load ${context} from the Internet Archive. Please try again later.`,
  );
};

const buildRequestInit = (options?: ArchiveRequestOptions): RequestInit => ({
  signal: options?.signal,
  ...(options?.forceRefresh ? { cache: 'no-store' } : {}),
});

const fetchRawJson = (
  url: string,
  context: string,
  options?: ArchiveRequestOptions,
): Promise<unknown> =>
  withArchiveOrgConcurrency(async () => {
    try {
      const response = await fetchWithRetry(
        url,
        buildRequestInit(options),
        2,
        1000,
        REQUEST_TIMEOUT_MS,
      );
      recordCacheAge(response);

      if (!response.ok) {
        throw new ArchiveServiceError(
          `Failed to fetch ${context}. Status: ${response.status} ${response.statusText}`,
          response.status,
          keyOfStatus(response.status),
          response.status === 400 ? await response.text() : undefined,
        );
      }

      const text = await response.text();
      if (!text) {
        throw new ArchiveServiceError(`Empty response for ${context}.`);
      }

      try {
        return JSON.parse(text) as unknown;
      } catch {
        throw new ArchiveServiceError(
          `Invalid JSON response for ${context}.`,
          undefined,
          SERVICE_I18N.archive.invalidJson,
        );
      }
    } catch (error) {
      return handleFetchError(error, context);
    }
  });

const throwIfAborted = (signal?: AbortSignal): void => {
  if (signal?.aborted) {
    throw new DOMException('The operation was aborted.', 'AbortError');
  }
};

const fetchValidated = async <T>(
  url: string,
  context: string,
  schema: z.ZodType<T>,
  options?: ArchiveRequestOptions,
): Promise<T> => {
  let lastZodError: z.ZodError | undefined;

  for (let attempt = 0; attempt < VALIDATION_MAX_ATTEMPTS; attempt++) {
    throwIfAborted(options?.signal);
    const raw = await fetchRawJson(url, context, options);
    throwIfAborted(options?.signal);
    const parsed = schema.safeParse(raw);
    if (parsed.success) {
      return parsed.data;
    }
    lastZodError = parsed.error;
    if (attempt < VALIDATION_MAX_ATTEMPTS - 1) {
      throwIfAborted(options?.signal);
      await delay(VALIDATION_BACKOFF_MS * 2 ** attempt);
      throwIfAborted(options?.signal);
    }
  }

  logger.warn(`[archiveService] Zod validation failed for ${context}`, lastZodError?.flatten());
  throw new ArchiveServiceError(
    `The Internet Archive returned an unexpected shape for ${context}. Please try again.`,
    undefined,
    SERVICE_I18N.archive.validationFailed,
  );
};

export const searchArchive = async (
  query: string,
  page: number,
  /** Empty: best match first. */
  sorts: string[] = ['-publicdate'],
  fields: string[] = [
    'identifier',
    'title',
    'creator',
    'language',
    'publicdate',
    'year',
    'mediatype',
    'uploader',
    'collection',
    'access-restricted-item',
    'week',
    'downloads',
    'avg_rating',
    'emulator',
  ],
  limit: number = SEARCH_PAGE_SIZE,
  options?: ArchiveRequestOptions,
): Promise<ArchiveSearchResponse> => {
  const params = new URLSearchParams({
    q: query,
    fl: fields.join(','),
    rows: limit.toString(),
    page: page.toString(),
    output: 'json',
  });

  for (const sort of sorts) params.append('sort[]', sort);

  const url = archiveUrl('advancedsearch.php', params);
  const data = await fetchValidated(url, 'search results', archiveSearchResponseSchema, options);
  // Zod infers string unions for mediatype; runtime values match `MediaType` / `ArchiveItemSummary`.
  return data as ArchiveSearchResponse;
};

export interface AccountUploadsRequest {
  page?: number;
  limit?: number;
  /** As in `searchArchive`, such as `-downloads`. */
  sort?: string;
  mediaType?: MediaType;
  language?: string;
  text?: string;
}

const included = (values: string[]) =>
  Object.fromEntries(values.map((value) => [value, 'inc' as const]));

const accountFilters = ({ mediaType, language }: AccountUploadsRequest) => {
  const languages = languageVariants(language);
  return {
    // Live concerts are audio with a type of their own.
    ...(mediaType && {
      mediatype: included(mediaType === 'audio' ? ['audio', 'etree'] : [mediaType]),
    }),
    ...(languages.length > 0 && { language: included(languages) }),
  };
};

/** The service uses the same status for every request that it does not understand. */
const isUnknownAccount = (error: unknown): boolean =>
  error instanceof ArchiveServiceError && !!error.answer?.includes('could not fetch an account');

/**
 * What one account uploaded, or `null` if there is no such account. The search cannot tell: it no
 * longer names the uploader of a find, and it only finds uploads by the full email address.
 * @param account The name in the address of the profile, with the `@`.
 */
export const getAccountUploads = async (
  account: string,
  request: AccountUploadsRequest = {},
  options?: ArchiveRequestOptions,
): Promise<AccountUploads | null> => {
  const { page = 1, limit = SEARCH_PAGE_SIZE, sort = '-downloads', text = '' } = request;
  const params = new URLSearchParams({
    page_type: 'account_details',
    page_target: account,
    page_elements: JSON.stringify(['uploads']),
    hits_per_page: String(limit),
    page: String(page),
    sort: sort.startsWith('-') ? `${sort.slice(1)}:desc` : `${sort}:asc`,
    aggregations: 'mediatype',
  });
  if (text.trim()) params.set('user_query', text.trim());
  // The service refuses an empty filter.
  const filters = accountFilters(request);
  if (Object.keys(filters).length > 0) params.set('filter_map', JSON.stringify(filters));
  const url = archiveUrl('services/search/beta/page_production/', params);
  try {
    const { response } = await fetchValidated(
      url,
      `uploads of ${account}`,
      accountUploadsSchema,
      options,
    );
    const { page_elements: elements, account_extra_info: info } = response.body;
    const { hits, aggregations } = elements.uploads;
    const { screenname, user_item_identifier: id, user_since: since } = info.account_details;
    return {
      account: { id, name: screenname, since },
      counts: Object.fromEntries(
        (aggregations?.mediatype.buckets ?? []).map(({ key, doc_count }) => [key, doc_count]),
      ),
      response: {
        numFound: hits.total,
        start: (page - 1) * limit,
        docs: hits.hits.map(({ fields }) => fields),
      } as ArchiveSearchResponse['response'],
    };
  } catch (error) {
    if (isUnknownAccount(error)) return null;
    throw error;
  }
};

const readCachedMetadata = async (
  identifier: string,
  options?: ArchiveRequestOptions,
): Promise<ArchiveMetadata | null> => {
  if (options?.forceRefresh) return null;
  const cachedData = await metadataCache.get(identifier);
  if (cachedData === undefined) return null;
  const cached = archiveMetadataSchema.safeParse(cachedData);
  return cached.success ? (cached.data as ArchiveMetadata) : null;
};

export const getItemMetadata = async (
  identifier: string,
  options?: ArchiveRequestOptions,
): Promise<ArchiveMetadata> => {
  const cached = await readCachedMetadata(identifier, options);
  if (cached) return cached;

  const url = archiveUrl(`metadata/${identifier}`);
  const data = await fetchValidated(
    url,
    `metadata for ${identifier}`,
    archiveMetadataSchema,
    options,
  );
  await metadataCache.set(identifier, data as ArchiveMetadata);
  return data as ArchiveMetadata;
};

/** The transfer of a long text can break off in the middle, after `fetchWithRetry` is done. */
const readTextFile = async (
  url: string,
  identifier: string,
  options?: ArchiveRequestOptions,
  triesLeft = 2,
): Promise<string> => {
  const response = await fetchWithRetry(
    url,
    buildRequestInit(options),
    2,
    1000,
    REQUEST_TIMEOUT_MS,
  );
  recordCacheAge(response);
  if (!response.ok) {
    throw new ArchiveServiceError(
      `Failed to fetch a text file of ${identifier}. Status: ${response.status}`,
      response.status,
      keyOfStatus(response.status),
    );
  }
  try {
    return decodeText(await response.arrayBuffer());
  } catch (error) {
    if (triesLeft === 0 || !(error instanceof TypeError)) throw error;
    await delay(VALIDATION_BACKOFF_MS);
    return readTextFile(url, identifier, options, triesLeft - 1);
  }
};

/**
 * `/cors/` is the address for other websites: `/stream/` answers with a web page that browsers do
 * not hand over, and `/download/` leads to servers the CSP does not allow.
 */
const loadTextFile = (identifier: string, name: string, options?: ArchiveRequestOptions) => {
  const path = name.split('/').map(encodeURIComponent).join('/');
  const url = archiveUrl(`cors/${encodeURIComponent(identifier)}/${path}`);
  return withArchiveOrgConcurrency(() => readTextFile(url, identifier, options));
};

/** Loads the subtitles of a film in the format that browsers read. */
export const getSubtitles = async (
  identifier: string,
  name: string,
  options?: ArchiveRequestOptions,
): Promise<string> => {
  try {
    const text = toWebVtt(await loadTextFile(identifier, name, options));
    if (text) return text;
    throw new ArchiveServiceError(`${name} has no subtitles.`, 404, SERVICE_I18N.archive.noText);
  } catch (error) {
    return handleFetchError(error, `subtitles of ${identifier}`);
  }
};

const noTextError = ({ metadata }: ArchiveMetadata) =>
  new ArchiveServiceError(
    `There is no plain text for ${metadata.identifier}.`,
    404,
    SERVICE_I18N.archive.noText,
  );

const resolvePublicPlainTextName = (item: ArchiveMetadata): string => {
  const id = item.metadata.identifier;
  if (item.metadata['access-restricted-item'] === 'true') {
    throw new ArchiveServiceError(
      `Plain text for ${id} is access-restricted.`,
      403,
      SERVICE_I18N.archive.locked,
    );
  }
  const name = findPlainTextFile(item.files);
  if (!name) {
    throw noTextError(item);
  }
  return name;
};

/** Loads the text of a book. */
export const getItemPlainText = async (
  identifier: string,
  options?: ArchiveRequestOptions,
): Promise<string> => {
  const item = await getItemMetadata(identifier, options);
  const name = resolvePublicPlainTextName(item);
  try {
    const text = (await loadTextFile(identifier, name, options)).replace(/\r\n?/g, '\n').trim();
    if (!text) throw noTextError(item);
    return text;
  } catch (error) {
    return handleFetchError(error, `plain text for ${identifier}`);
  }
};

/**
 * The time stamp of the saved copy of a page that is closest to a date, such as "20100614".
 * Without a date it is the newest one. The full index at web.archive.org/cdx does not let web
 * pages of others read its answers, so this is the only way without a server.
 */
export const getClosestSnapshot = async (
  address: string,
  date: string,
  options?: ArchiveRequestOptions,
): Promise<string | null> => {
  const params = new URLSearchParams({ url: address });
  if (date) params.set('timestamp', date);
  const { archived_snapshots: found } = await fetchValidated(
    archiveUrl('wayback/available', params),
    `saved copies of ${address}`,
    closestSnapshotSchema,
    options,
  );
  return found.closest?.timestamp ?? null;
};

export const getItemCount = async (query: string): Promise<number> => {
  const params = new URLSearchParams({
    q: query,
    rows: '0',
    output: 'json',
  });

  const url = archiveUrl('advancedsearch.php', params);
  const data = await fetchValidated(
    url,
    `item count for query "${query}"`,
    archiveSearchResponseSchema,
  );

  return data.response?.numFound ?? 0;
};

export const getReviewsByUploader = async (
  uploader: string,
  page: number,
  limit = 10,
): Promise<ArchiveSearchResponse> => {
  const query = `reviewer:("${escapeArchiveQueryLiteral(uploader)}")`;
  const fields = [
    'identifier',
    'title',
    'creator',
    'language',
    'publicdate',
    'mediatype',
    'uploader',
    'reviewdate',
    'reviewer',
    'reviewtitle',
    'reviewbody',
    'access-restricted-item',
  ];

  const answer = await searchArchive(query, page, ['-reviewdate'], fields, limit);
  const docs = answer.response.docs
    .map((find) => pickReviewBy(uploader, find))
    .filter((review) => review !== null);
  return { ...answer, response: { ...answer.response, docs } };
};
