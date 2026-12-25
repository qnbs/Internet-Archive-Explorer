import { getDefaultStore } from 'jotai';
import { z } from 'zod';
import { metadataCache } from '@/services/cacheService';
import { lastCacheAgeAtom } from '@/store/cacheAge';
import type { ArchiveMetadata, ArchiveSearchResponse, WaybackResponse } from '@/types';
import {
  archiveMetadataSchema,
  archiveSearchResponseSchema,
  SERVICE_I18N,
  waybackCdxJsonSchema,
} from '@/types/archiveSchemas';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';
import { delay, fetchWithRetry } from '@/utils/fetchWithRetry';
import { logger } from '@/utils/logger';
import { withArchiveOrgConcurrency } from '@/utils/requestQueue';
import { SW_CACHE_TIME_HEADER } from '@/utils/swCacheHeaders';

const jotaiStore = getDefaultStore();

const API_BASE_URL = 'https://archive.org';
const SEARCH_PAGE_SIZE = 24;
/** Slightly above service worker `API_NETWORK_TIMEOUT_MS` so the client does not abort first */
const REQUEST_TIMEOUT_MS = 32000;

export type ArchiveRequestOptions = {
  signal?: AbortSignal;
};
const VALIDATION_MAX_ATTEMPTS = 3;
const VALIDATION_BACKOFF_MS = 400;

const recordCacheAge = (response: Response): void => {
  const cacheTime = response.headers.get(SW_CACHE_TIME_HEADER);
  jotaiStore.set(lastCacheAgeAtom, cacheTime ? Number(cacheTime) : null);
};

/** HTTP statuses worth retrying at the fetch layer (TanStack uses {@link ArchiveServiceError.retryable}). */
export const httpStatusAllowsRetry = (status: number): boolean => {
  if (status === 408 || status === 429) return true;
  return status >= 500;
};

export class ArchiveServiceError extends Error {
  readonly statusCode?: number;
  readonly i18nKey?: string;
  /** When false, TanStack Query should not re-run the query (validation/4xx). */
  readonly retryable: boolean;
  constructor(message: string, statusCode?: number, i18nKey?: string, retryable = true) {
    super(message);
    this.name = 'ArchiveServiceError';
    this.statusCode = statusCode;
    this.i18nKey = i18nKey;
    this.retryable = retryable;
  }
}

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
    );
  }

  throw new ArchiveServiceError(
    `Could not load ${context} from the Internet Archive. Please try again later.`,
  );
};

const fetchRawJson = (
  url: string,
  context: string,
  options?: ArchiveRequestOptions,
): Promise<unknown> =>
  withArchiveOrgConcurrency(async () => {
    try {
      const response = await fetchWithRetry(
        url,
        { signal: options?.signal },
        2,
        1000,
        REQUEST_TIMEOUT_MS,
      );
      recordCacheAge(response);

      if (!response.ok) {
        throw new ArchiveServiceError(
          `Failed to fetch ${context}. Status: ${response.status} ${response.statusText}`,
          response.status,
          undefined,
          httpStatusAllowsRetry(response.status),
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
          false,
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
    false,
  );
};

export const searchArchive = async (
  query: string,
  page: number,
  sorts: string[] = [],
  fields: string[] = [
    'identifier',
    'title',
    'creator',
    'publicdate',
    'year',
    'mediatype',
    'uploader',
    'access-restricted-item',
    'week',
    'downloads',
    'avg_rating',
  ],
  limit: number = SEARCH_PAGE_SIZE,
  options?: ArchiveRequestOptions,
): Promise<ArchiveSearchResponse> => {
  const params = new URLSearchParams({
    q: query || 'featured',
    fl: fields.join(','),
    rows: limit.toString(),
    page: page.toString(),
    output: 'json',
  });

  if (sorts.length > 0) {
    sorts.forEach((sort) => params.append('sort[]', sort));
  } else if (query !== 'featured') {
    params.append('sort[]', '-publicdate');
  }

  const url = `${API_BASE_URL}/advancedsearch.php?${params.toString()}`;
  const data = await fetchValidated(url, 'search results', archiveSearchResponseSchema, options);
  // Zod infers string unions for mediatype; runtime values match `MediaType` / `ArchiveItemSummary`.
  return data as ArchiveSearchResponse;
};

export const getItemMetadata = async (
  identifier: string,
  options?: ArchiveRequestOptions,
): Promise<ArchiveMetadata> => {
  const cachedData = await metadataCache.get(identifier);
  if (cachedData !== undefined) {
    const cached = archiveMetadataSchema.safeParse(cachedData);
    if (cached.success) {
      return cached.data as ArchiveMetadata;
    }
  }

  const url = `${API_BASE_URL}/metadata/${identifier}`;
  const data = await fetchValidated(
    url,
    `metadata for ${identifier}`,
    archiveMetadataSchema,
    options,
  );
  await metadataCache.set(identifier, data as ArchiveMetadata);
  return data as ArchiveMetadata;
};

export const getItemPlainText = (
  identifier: string,
  options?: ArchiveRequestOptions,
): Promise<string> =>
  withArchiveOrgConcurrency(async () => {
    const txtUrl = `${API_BASE_URL}/stream/${identifier}/${identifier}_djvu.txt`;
    const fetchInit = { signal: options?.signal };

    try {
      const response = await fetchWithRetry(txtUrl, fetchInit, 2, 1000, REQUEST_TIMEOUT_MS);
      recordCacheAge(response);
      if (!response.ok) {
        if (response.status === 404) {
          const fallbackResponse = await fetchWithRetry(
            `${API_BASE_URL}/stream/${identifier}/${identifier}.txt`,
            fetchInit,
            2,
            1000,
            REQUEST_TIMEOUT_MS,
          );
          if (fallbackResponse.ok) {
            recordCacheAge(fallbackResponse);
            return (await fallbackResponse.text()).replace(/(\r\n|\n|\r)/gm, '\n').trim();
          }

          throw new ArchiveServiceError(
            `Failed to fetch plain text for ${identifier}. Status: ${fallbackResponse.status}`,
            fallbackResponse.status,
            undefined,
            httpStatusAllowsRetry(fallbackResponse.status),
          );
        }

        throw new ArchiveServiceError(
          `Failed to fetch plain text for ${identifier}. Status: ${response.status}`,
          response.status,
          undefined,
          httpStatusAllowsRetry(response.status),
        );
      }

      const text = await response.text();
      return text.replace(/(\r\n|\n|\r)/gm, '\n').trim();
    } catch (error) {
      return handleFetchError(error, `plain text for ${identifier}`);
    }
  });

export const searchWaybackMachine = async (url: string): Promise<WaybackResponse> => {
  const cdxUrl = `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(url)}&output=json&fl=timestamp,original&collapse=digest`;
  const data = await fetchValidated(cdxUrl, 'Wayback Machine results', waybackCdxJsonSchema);

  if (!Array.isArray(data) || data.length === 0) {
    return [];
  }

  const rows = data.slice(1);
  const snapshots: WaybackResponse = rows
    .filter(
      (row): row is [string, string] =>
        Array.isArray(row) &&
        row.length >= 2 &&
        typeof row[0] === 'string' &&
        typeof row[1] === 'string',
    )
    .map((row) => [row[0], row[1]]);

  return snapshots;
};

export const getItemCount = async (query: string): Promise<number> => {
  const params = new URLSearchParams({
    q: query,
    rows: '0',
    output: 'json',
  });

  const url = `${API_BASE_URL}/advancedsearch.php?${params.toString()}`;
  const data = await fetchValidated(
    url,
    `item count for query "${query}"`,
    archiveSearchResponseSchema,
  );

  return data.response?.numFound ?? 0;
};

export const getReviewsByUploader = (
  uploader: string,
  page: number,
  limit = 10,
): Promise<ArchiveSearchResponse> => {
  const query = `reviewer:("${escapeArchiveQueryLiteral(uploader)}")`;
  const fields = [
    'identifier',
    'title',
    'creator',
    'publicdate',
    'mediatype',
    'uploader',
    'reviewdate',
    'reviewtitle',
    'reviewbody',
    'access-restricted-item',
  ];

  return searchArchive(query, page, ['-reviewdate'], fields, limit);
};
