import { afterEach, expect, it, vi } from 'vitest';
import { getItemMetadata } from '@/services/archiveService';
import { formatArchiveError } from '@/utils/archiveErrorMessage';

vi.mock('@/utils/fetchWithRetry', () => ({
  delay: async () => undefined,
  fetchWithRetry: (url: string) => fetch(url),
}));

const answerWith = (answer: () => Promise<Response>) => vi.stubGlobal('fetch', vi.fn(answer));
const messageOf = async (identifier: string) => {
  const error = await getItemMetadata(identifier).catch((reason: unknown) => reason);
  return formatArchiveError(error, (key) => key);
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it.each([
  [404, 'archiveMissing'],
  [403, 'archiveLocked'],
  [429, 'archiveBusy'],
  [503, 'archiveUnavailable'],
])('explains the status %i', async (status, key) => {
  answerWith(async () => new Response('', { status }));
  expect(await messageOf(`status-${status}`)).toBe(`common:serviceErrors.${key}`);
});

it('explains that the archive is out of reach', async () => {
  answerWith(() => Promise.reject(new TypeError('Failed to fetch')));
  expect(await messageOf('network')).toBe('common:serviceErrors.archiveNetwork');
});

it('says so when the device is offline', () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  expect(formatArchiveError(new Error('x'), (key) => key)).toBe('common:offline.message');
});

it('never shows the raw text of an unknown error', () => {
  expect(formatArchiveError(new Error('secret detail'), (key) => key)).toBe('common:error');
});
