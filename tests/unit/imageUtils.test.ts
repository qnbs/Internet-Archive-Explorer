import { afterEach, describe, expect, it, vi } from 'vitest';
import { urlToBase64 } from '@/utils/imageUtils';

function createImageResponse(
  bytes: Uint8Array = new Uint8Array([137, 80, 78, 71]),
  contentType = 'image/png',
): Response {
  const blob = new Blob([bytes], { type: contentType });
  return new Response(blob, {
    status: 200,
    headers: { 'Content-Type': contentType },
  });
}

describe('urlToBase64 (server-less GitHub Pages image analysis)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('never calls the non-existent /proxy endpoint and uses archive.org CORS image service for /download/ URLs', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(createImageResponse(new Uint8Array([1, 2, 3]), 'image/jpeg'));

    const result = await urlToBase64('https://archive.org/download/nasa_apollo_11/photo%201.jpg');

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const requestedUrl = String(fetchSpy.mock.calls[0]?.[0] ?? '');
    expect(requestedUrl).not.toContain('/proxy');
    expect(requestedUrl).toBe(
      'https://archive.org/services/get-item-image.php?identifier=nasa_apollo_11',
    );
    expect(result.mimeType).toBe('image/jpeg');
    expect(result.base64.length).toBeGreaterThan(0);
  });

  it('fetches direct CORS image URLs without /proxy', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(createImageResponse(new Uint8Array([4, 5, 6]), 'image/png'));

    const directUrl = 'https://archive.org/services/get-item-image.php?identifier=met_painting';
    const result = await urlToBase64(directUrl);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(String(fetchSpy.mock.calls[0]?.[0] ?? '')).toBe(directUrl);
    expect(result.mimeType).toBe('image/png');
    expect(result.base64.length).toBeGreaterThan(0);
  });

  it('rejects non-image responses (e.g. HTML error pages) with an explicit CORS/unavailable error', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('<html>Not Found</html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
      }),
    );

    await expect(
      urlToBase64('https://archive.org/services/get-item-image.php?identifier=restricted_item'),
    ).rejects.toMatchObject({
      name: 'ImageCorsFetchError',
      i18nKey: 'common:imageViewer.analysisCorsUnavailable',
    });
  });

  it('reports an honest CORS error when direct fetch is blocked and no proxy exists', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(
      urlToBase64('https://archive.org/download/private_item/image.jpg'),
    ).rejects.toMatchObject({
      name: 'ImageCorsFetchError',
      i18nKey: 'common:imageViewer.analysisCorsUnavailable',
    });

    for (const call of fetchSpy.mock.calls) {
      expect(String(call[0])).not.toContain('/proxy');
    }
  });
});
