import { getDefaultStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lastCacheAgeAtom } from '@/store/cacheAge';
import { SW_CACHE_TIME_HEADER } from '@/utils/swCacheHeaders';

vi.mock('@/services/cacheService', () => ({
  metadataCache: {
    get: vi.fn(),
    set: vi.fn(),
  },
}));

vi.mock('@/utils/logger', () => ({
  logger: {
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    info: vi.fn(),
  },
}));

import {
  ArchiveServiceError,
  getItemCount,
  getItemMetadata,
  getReviewsByUploader,
  searchArchive,
} from '@/services/archiveService';
import { metadataCache } from '@/services/cacheService';
import { SERVICE_I18N } from '@/types/archiveSchemas';

const validSearchPayload = {
  response: {
    numFound: 2,
    start: 0,
    docs: [
      {
        identifier: 'item-1',
        title: 'First',
        publicdate: '2020-01-01T00:00:00Z',
        mediatype: 'texts',
      },
      {
        identifier: 'item-2',
        title: 'Second',
        publicdate: '2021-06-15T00:00:00Z',
        mediatype: 'texts',
      },
    ],
  },
};

const validMetadataPayload = {
  metadata: {
    identifier: 'item-1',
    title: 'First',
    publicdate: '2020-01-01T00:00:00Z',
    mediatype: 'texts',
  },
  files: [{ name: 'a.txt', source: 'original', format: 'Text' }],
};

describe('archiveService', () => {
  beforeEach(() => {
    vi.mocked(metadataCache.get).mockReset();
    vi.mocked(metadataCache.set).mockReset();
    getDefaultStore().set(lastCacheAgeAtom, null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('searchArchive records X-SW-Cache-Time into lastCacheAgeAtom', async () => {
    const stamp = 1_700_000_000_000;
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(validSearchPayload), {
        status: 200,
        headers: { [SW_CACHE_TIME_HEADER]: String(stamp) },
      }),
    );

    await searchArchive('q', 0);

    expect(getDefaultStore().get(lastCacheAgeAtom)).toBe(stamp);
  });

  it('searchArchive parses a valid Archive JSON response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(validSearchPayload), { status: 200 }),
    );

    const result = await searchArchive('test query', 0, [], ['identifier', 'title'], 10);

    expect(result.response?.numFound).toBe(2);
    expect(result.response?.docs[0]?.identifier).toBe('item-1');
    expect(fetch).toHaveBeenCalled();
  });

  it('searchArchive maps TypeError to ArchiveServiceError', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'));

    await expect(searchArchive('q', 0)).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof ArchiveServiceError &&
        /network error occurred/i.test((err as ArchiveServiceError).message),
    );
  });

  it('searchArchive throws validation error after repeated invalid shapes', async () => {
    const badBody = JSON.stringify({ response: 'not-an-object' });
    vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
      Promise.resolve(new Response(badBody, { status: 200 })),
    );

    await expect(searchArchive('q', 0)).rejects.toMatchObject({
      name: 'ArchiveServiceError',
      i18nKey: SERVICE_I18N.archive.validationFailed,
      retryable: false,
    });
    expect(fetch).toHaveBeenCalled();
  });

  it('getItemMetadata returns cached value when schema-valid', async () => {
    vi.mocked(metadataCache.get).mockResolvedValue(validMetadataPayload as never);
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(new Error('fetch should not run'));

    const meta = await getItemMetadata('item-1');

    expect(meta.metadata.identifier).toBe('item-1');
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(metadataCache.set).not.toHaveBeenCalled();
  });

  it('getItemMetadata fetches and caches on cache miss', async () => {
    vi.mocked(metadataCache.get).mockResolvedValue(undefined);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(validMetadataPayload), { status: 200 }),
    );

    const meta = await getItemMetadata('item-1');

    expect(meta.metadata.title).toBe('First');
    expect(metadataCache.set).toHaveBeenCalledWith('item-1', expect.any(Object));
  });

  it('getItemMetadata accepts files without format so audio selection still works', async () => {
    vi.mocked(metadataCache.get).mockResolvedValue(undefined);
    const payload = {
      metadata: {
        identifier: 'item-no-format',
        title: 'Audio Without Format',
        publicdate: '2020-01-01',
        mediatype: 'audio',
      },
      files: [{ name: 'tracks/01.mp3', source: 'original' }],
    };
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(payload), { status: 200 }),
    );

    const meta = await getItemMetadata('item-no-format');
    expect(meta.files[0]?.format).toBe('');
  });

  it('getItemCount returns numFound', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(validSearchPayload), { status: 200 }),
    );

    await expect(getItemCount('anything')).resolves.toBe(2);
  });

  it('getReviewsByUploader preserves its uploader as an escaped query literal', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify(validSearchPayload), { status: 200 }));

    await getReviewsByUploader(String.raw`account\name"quoted`, 1);

    const requestUrl = new URL(String(fetchSpy.mock.calls[0]?.[0]));
    expect(requestUrl.searchParams.get('q')).toBe(String.raw`reviewer:("account\\name\"quoted")`);
  });
});
