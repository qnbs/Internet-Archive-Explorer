import type { ArchiveFile } from '@/types';
import { fetchWithTimeout } from '@/utils/fetchWithTimeout';

/**
 * A list of preferred image formats for web display, ordered by preference.
 */
const PREFERRED_FORMATS = ['PNG', 'JPEG', 'Single Page Processed JP2 ZIP', 'GIF'];

/** A picture that the archive picks or draws itself, such as the wave of a recording. */
export const getItemImageUrl = (identifier: string): string =>
  `https://archive.org/services/get-item-image.php?identifier=${encodeURIComponent(identifier)}`;

export class ImageCorsFetchError extends Error {
  readonly code = 'IMAGE_CORS_UNAVAILABLE' as const;
  readonly i18nKey = 'common:imageViewer.analysisCorsUnavailable' as const;

  constructor(
    message = 'This image cannot be loaded directly in the browser for AI analysis (blocked by CORS or access restrictions without a proxy server).',
  ) {
    super(message);
    this.name = 'ImageCorsFetchError';
  }
}

/**
 * Extracts the Internet Archive item identifier from an `archive.org/download/<id>/...` URL.
 */
function extractArchiveDownloadIdentifier(imageUrl: string): string | null {
  try {
    const parsed = new URL(imageUrl);
    if (parsed.hostname !== 'archive.org' && parsed.hostname !== 'www.archive.org') {
      return null;
    }
    const match = parsed.pathname.match(/^\/download\/([^/]+)\//);
    return match?.[1] ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

/**
 * Builds an ordered list of direct browser-fetchable image URLs (no server `/proxy`).
 *
 * `archive.org/download/<id>/<file>` redirects to storage nodes (`dn*.archive.org` /
 * `ia*.us.archive.org`) that do not send `Access-Control-Allow-Origin` and sit outside
 * the static app's CSP `connect-src`. By contrast, `archive.org/services/get-item-image.php`
 * responds directly from `archive.org` with `Access-Control-Allow-Origin: *`, so it is
 * preferred whenever the source URL is an `archive.org/download/` path.
 */
function buildDirectImageCandidates(imageUrl: string, fallbackIdentifier?: string): string[] {
  const candidates: string[] = [];
  const addCandidate = (url: string | null) => {
    if (url && !candidates.includes(url)) {
      candidates.push(url);
    }
  };

  const downloadId = extractArchiveDownloadIdentifier(imageUrl);
  if (downloadId) {
    addCandidate(getItemImageUrl(downloadId));
  } else {
    addCandidate(imageUrl);
  }

  if (fallbackIdentifier) {
    addCandidate(getItemImageUrl(fallbackIdentifier));
  }

  return candidates;
}

const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  if (bytes.byteLength === 0) {
    throw new ImageCorsFetchError();
  }
  const chunkSize = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.byteLength; i += chunkSize) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + chunkSize)));
  }
  return btoa(parts.join(''));
};

/**
 * Finds the best-quality, web-compatible image URL from a list of files for an Internet Archive item.
 *
 * @param files - The array of file objects from the item's metadata.
 * @param identifier - The identifier of the Internet Archive item.
 * @returns The full URL to the best image file, or null if no suitable file is found.
 */
export const findBestImageUrl = (files: ArchiveFile[], identifier: string): string | null => {
  if (!files || files.length === 0) {
    return null;
  }

  let bestFile: ArchiveFile | null = null;

  // First pass: Look for preferred formats, excluding thumbnails.
  for (const format of PREFERRED_FORMATS) {
    const foundFile = files.find(
      (f) => f.format === format && !f.name.toLowerCase().includes('thumb'),
    );
    if (foundFile) {
      bestFile = foundFile;
      break;
    }
  }

  // Second pass (fallback): If no preferred format is found, take the largest JPG or PNG file.
  if (!bestFile) {
    const imageFiles = files
      .filter(
        (f) =>
          (f.format.toLowerCase().includes('jpeg') || f.format.toLowerCase().includes('png')) &&
          !f.name.toLowerCase().includes('thumb') &&
          f.size,
      )
      .sort((a, b) => Number(b.size!) - Number(a.size!));

    if (imageFiles.length > 0) {
      bestFile = imageFiles[0];
    }
  }

  // Final fallback: Use the item's main image service if all else fails.
  if (!bestFile && files.some((f) => f.format === 'Item Image')) {
    return getItemImageUrl(identifier);
  }

  if (bestFile) {
    return `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(bestFile.name)}`;
  }

  return null;
};

/**
 * The thumbnail of a find. `/cors/` sends the same file as `/download/`, but without a detour and
 * with the permission to read it. Only then the service worker can store it.
 */
export const getArchiveThumbnailUrl = (identifier: string): string =>
  `https://archive.org/cors/${encodeURIComponent(identifier)}/__ia_thumb.jpg`;

export interface CoverAddress {
  // Before `src`, because the browser starts to load as soon as it knows the address.
  crossOrigin?: 'anonymous';
  src: string;
}

/** Where the cover can be, the best place first. */
export const coverAddresses = (identifier: string): CoverAddress[] => [
  { crossOrigin: 'anonymous', src: getArchiveThumbnailUrl(identifier) },
  { src: `https://archive.org/download/${encodeURIComponent(identifier)}/__ia_thumb.jpg` },
];

/**
 * For some finds without a picture the archive sends its temple, as if it were one. It is always
 * 320 by 220 pixels, while a real thumbnail is at most 180 wide.
 */
export const isArchiveTemple = ({ naturalWidth, naturalHeight }: HTMLImageElement): boolean =>
  naturalWidth === 320 && naturalHeight === 220;

/**
 * Fetches an image directly from the browser (without any server-side proxy) and converts it
 * to a base64 payload suitable for multimodal AI requests.
 *
 * Throws `ImageCorsFetchError` when no CORS-accessible image response is available.
 */
export const urlToBase64 = async (
  imageUrl: string,
  fallbackIdentifier?: string,
): Promise<{ base64: string; mimeType: string }> => {
  const candidates = buildDirectImageCandidates(imageUrl, fallbackIdentifier);

  for (const candidateUrl of candidates) {
    try {
      const response = await fetchWithTimeout(candidateUrl, { mode: 'cors' }, 15000);
      if (!response.ok) {
        continue;
      }

      const mimeType =
        response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() ?? '';
      if (!mimeType.startsWith('image/')) {
        continue;
      }

      const base64 = arrayBufferToBase64(await response.arrayBuffer());
      return { base64, mimeType };
    } catch {
      // Try next CORS-compatible candidate; if none succeed, report honestly below.
    }
  }

  throw new ImageCorsFetchError();
};

/** The best picture of a find, or the one that the archive shows for it. */
export const bestImageUrl = (files: ArchiveFile[] | undefined, identifier: string): string =>
  findBestImageUrl(files ?? [], identifier) ?? getItemImageUrl(identifier);
