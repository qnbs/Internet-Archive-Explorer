import { getDefaultStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { analyzeImage, extractEntities, generateStory, recommendGames } from '@/services/aiService';
import { defaultSettings, settingsAtom } from '@/store/settings';

const KEY = `AIza${'0'.repeat(35)}`;
const fetchMock = vi.fn<typeof fetch>();

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers });
const answer = (text: string, finishReason = 'STOP') =>
  json({ candidates: [{ finishReason, content: { parts: [{ text }] } }] });
const failure = (status: number, message = '', headers = {}) =>
  json({ error: { message } }, status, headers);

const useModel = (geminiModel: unknown) =>
  getDefaultStore().set(settingsAtom, {
    ...defaultSettings,
    geminiModel: geminiModel as string,
  });
const sentRequest = (call = 0) => {
  const [url, init] = fetchMock.mock.calls[call];
  return { url: String(url), init, body: JSON.parse(String(init?.body)) };
};
const story = () => generateStory('A lighthouse', 'en');

beforeEach(() => {
  sessionStorage.setItem('gemini_api_key', KEY);
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => answer('Once upon a time'));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  sessionStorage.clear();
  getDefaultStore().set(settingsAtom, defaultSettings);
});

describe('request', () => {
  it('sends the key in a header and never in the address', async () => {
    await expect(story()).resolves.toBe('Once upon a time');
    const { url, init } = sentRequest();
    expect(url).toMatch(/^https:\/\/generativelanguage\.googleapis\.com\//);
    expect(url).not.toContain(KEY);
    expect([init?.cache, init?.redirect, init?.credentials, init?.referrerPolicy]).toEqual([
      'no-store',
      'error',
      'omit',
      'no-referrer',
    ]);
    expect(init?.headers).toMatchObject({ 'x-goog-api-key': KEY });
  });

  it.each([
    ['the default model', defaultSettings.geminiModel, 'gemini-3.8-flash'],
    ['the chosen model', 'gemini-3.1-pro-preview', 'gemini-3.1-pro-preview'],
    ['a model typed by the user', 'gemini-9-custom-test', 'gemini-9-custom-test'],
    ['a model in capitals', ' GEMINI-3.8-FLASH ', 'gemini-3.8-flash'],
    ['the default for a damaged setting', 42, 'gemini-3.8-flash'],
  ])('uses %s', async (_name, stored, expected) => {
    useModel(stored);
    await story();
    expect(sentRequest().url).toContain(`/models/${expected}:generateContent`);
  });

  it('sends the image and asks for JSON in a fixed form', async () => {
    fetchMock.mockResolvedValue(answer('{"description":"A cat","tags":["cat"]}'));
    await expect(analyzeImage('AAAA', 'image/png', 'en')).resolves.toEqual({
      description: 'A cat',
      tags: ['cat'],
    });
    const { body } = sentRequest();
    expect(body.contents[0].parts[1]).toEqual({
      inlineData: { data: 'AAAA', mimeType: 'image/png' },
    });
    expect(body.generationConfig.responseSchema).toMatchObject({
      type: 'OBJECT',
      required: ['description', 'tags'],
      properties: { tags: { type: 'ARRAY', items: { type: 'STRING' } } },
    });
  });

  it('asks for nothing without a key', async () => {
    sessionStorage.clear();
    await expect(story()).rejects.toMatchObject({ code: 'NO_API_KEY' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('answers', () => {
  it('leaves out the thoughts of the model', async () => {
    fetchMock.mockResolvedValue(
      json({
        candidates: [
          {
            finishReason: 'STOP',
            content: {
              parts: [{ text: 'secret', thought: true }, { text: '<think>x</think>End' }],
            },
          },
        ],
      }),
    );
    await expect(story()).resolves.toBe('End');
  });

  it('marks a text that was cut off', async () => {
    fetchMock.mockResolvedValue(answer('Once upon', 'MAX_TOKENS'));
    await expect(story()).resolves.toBe('Once upon …');
  });

  it.each([
    ['an empty text', () => answer(''), 'EMPTY'],
    ['only thoughts before the limit', () => answer('<think>so', 'MAX_TOKENS'), 'TRUNCATED'],
    ['a refusal', () => answer('', 'SAFETY'), 'BLOCKED'],
    ['a blocked question', () => json({ promptFeedback: { blockReason: 'OTHER' } }), 'BLOCKED'],
    ['an unknown form', () => json({ candidates: 'x' }), 'INVALID_FORMAT'],
  ])('reports %s', async (_name, reply, code) => {
    fetchMock.mockImplementation(async () => reply());
    await expect(story()).rejects.toMatchObject({ code });
  });

  it.each([
    ['cut off', 'MAX_TOKENS', 'TRUNCATED'],
    ['broken', 'STOP', 'INVALID_FORMAT'],
  ])('tells JSON that is %s from other problems', async (_name, finish, code) => {
    fetchMock.mockResolvedValue(answer('{"people":["Ada"', finish));
    await expect(extractEntities('text', 'en')).rejects.toMatchObject({ code });
  });

  it('recommends only games from the list', async () => {
    fetchMock.mockResolvedValue(answer('{"recommendations":["b","made-up","b"]}'));
    const games = ['a', 'b'].map((identifier) => ({ identifier, title: identifier }));
    await expect(recommendGames('space', games)).resolves.toEqual(['b']);
  });
});

describe('failures', () => {
  it.each([
    [400, 'API key not valid. Please pass a valid API key.', 'INVALID_KEY'],
    [400, 'Something else', 'UNKNOWN'],
    [401, '', 'INVALID_KEY'],
    [402, '', 'QUOTA'],
    [403, '', 'NO_ACCESS'],
    [404, '', 'MODEL_NOT_FOUND'],
    [429, '', 'RATE_LIMIT'],
    [429, 'You exceeded your current quota', 'QUOTA'],
    [500, '', 'UNAVAILABLE'],
  ])('turns HTTP %i "%s" into %s', async (status, message, code) => {
    fetchMock.mockImplementation(async () => failure(status, message));
    const error = await story().catch((e: unknown) => e);
    expect(error).toMatchObject({ code });
    expect(String(error)).not.toContain(KEY);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('reports a lost connection', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(story()).rejects.toMatchObject({ code: 'NETWORK' });
  });

  it('never replays a generation even after a short Retry-After', async () => {
    fetchMock.mockImplementationOnce(async () => failure(429, '', { 'Retry-After': '0' }));
    await expect(story()).rejects.toMatchObject({ code: 'RATE_LIMIT' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not wait for a long time', async () => {
    fetchMock.mockImplementation(async () => failure(429, '', { 'Retry-After': '3600' }));
    await expect(story()).rejects.toMatchObject({ code: 'RATE_LIMIT' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

it('does not send when AI is disabled', async () => {
  getDefaultStore().set(settingsAtom, { ...defaultSettings, enableAiFeatures: false });
  await expect(story()).rejects.toMatchObject({ code: 'DISABLED' });
  expect(fetchMock).not.toHaveBeenCalled();
});
it('does not let parseable but truncated JSON change the library', async () => {
  fetchMock.mockResolvedValue(answer('{"recommendations":["a"]}', 'MAX_TOKENS'));
  await expect(recommendGames('space', [{ identifier: 'a', title: 'A' }])).rejects.toMatchObject({
    code: 'TRUNCATED',
  });
});

it('cancels a queued job even if the original model is restored', async () => {
  const pending = story();
  useModel('gemini-9-other');
  useModel(defaultSettings.geminiModel);
  await expect(pending).rejects.toMatchObject({ code: 'CANCELLED' });
  expect(fetchMock).not.toHaveBeenCalled();
});

it('ignores a body that arrives after sign-out', async () => {
  const { clearGeminiApiKey } = await import('@/services/geminiApiKeyStorage');
  const response = answer('late');
  const original = response.text.bind(response);
  vi.spyOn(response, 'text').mockImplementation(async () => {
    clearGeminiApiKey();
    return original();
  });
  fetchMock.mockResolvedValue(response);
  await expect(story()).rejects.toMatchObject({ code: 'CANCELLED' });
  expect(fetchMock.mock.calls[0][1]?.signal?.aborted).toBe(true);
});

it.each(['expired', 'broken'])(
  'uses the key on the first request with stored token state %s',
  async (state) => {
    sessionStorage.setItem(
      'gemini_oauth_token_v1',
      state === 'expired' ? JSON.stringify({ expiresAt: 1 }) : '{',
    );
    await expect(story()).resolves.toBe('Once upon a time');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(new Headers(sentRequest().init?.headers).has('x-goog-api-key')).toBe(true);
    expect(sessionStorage.getItem('gemini_oauth_token_v1')).toBeNull();
  },
);

it('does not silently switch credentials if OAuth expires while waiting', async () => {
  const { setStoredOAuthToken } = await import('@/services/geminiAuthStorage');
  vi.useFakeTimers();
  setStoredOAuthToken('synthetic', 120, 'test');
  const pending = story();
  vi.setSystemTime(Date.now() + 65000);
  const check = expect(pending).rejects.toMatchObject({ code: 'CANCELLED' });
  await vi.advanceTimersByTimeAsync(500);
  await check;
  expect(fetchMock).not.toHaveBeenCalled();
});
