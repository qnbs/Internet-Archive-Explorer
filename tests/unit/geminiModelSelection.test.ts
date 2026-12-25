import { getDefaultStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { generateStory, getSummary } from '@/services/geminiService';
import { defaultSettings, settingsAtom } from '@/store/settings';

const generateContentMock = vi.fn();

vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    models = {
      generateContent: generateContentMock,
    };
  },
  Type: {
    OBJECT: 'OBJECT',
    STRING: 'STRING',
    ARRAY: 'ARRAY',
  },
}));

describe('Gemini model selection (1e)', () => {
  beforeEach(() => {
    sessionStorage.setItem('gemini_api_key', `AIza${'0'.repeat(35)}`);
    getDefaultStore().set(settingsAtom, defaultSettings);
    generateContentMock.mockReset();
    generateContentMock.mockResolvedValue({ text: 'Generated output' });
  });

  afterEach(() => {
    sessionStorage.clear();
    getDefaultStore().set(settingsAtom, defaultSettings);
  });

  it('uses an active default model instead of retired gemini-3-pro-preview or deprecated gemini-2.5-flash', async () => {
    await getSummary('Sample archival text', 'en', 'simple');
    await generateStory('A lighthouse keeper in 1920', 'en');

    expect(generateContentMock).toHaveBeenCalledTimes(2);
    const firstModel = generateContentMock.mock.calls[0]?.[0]?.model as string;
    const secondModel = generateContentMock.mock.calls[1]?.[0]?.model as string;

    expect(firstModel).not.toBe('gemini-2.5-flash');
    expect(firstModel).not.toBe('gemini-3-pro-preview');
    expect(secondModel).not.toBe('gemini-2.5-flash');
    expect(secondModel).not.toBe('gemini-3-pro-preview');
    expect(firstModel).toBe('gemini-3.8-flash');
    expect(secondModel).toBe('gemini-3.8-flash');
  });

  it('uses the user-selected Gemini model from settings for AI requests', async () => {
    getDefaultStore().set(settingsAtom, {
      ...defaultSettings,
      geminiModel: 'gemini-3.1-pro-preview',
    });

    await generateStory('An archival mystery', 'de');

    expect(generateContentMock).toHaveBeenCalledTimes(1);
    expect(generateContentMock.mock.calls[0]?.[0]?.model).toBe('gemini-3.1-pro-preview');
  });

  it('supports a custom Gemini model ID from settings without silently replacing it', async () => {
    getDefaultStore().set(settingsAtom, {
      ...defaultSettings,
      geminiModel: 'gemini-9-custom-test',
    });

    await getSummary('Historical letter', 'de', 'detailed');

    expect(generateContentMock).toHaveBeenCalledTimes(1);
    expect(generateContentMock.mock.calls[0]?.[0]?.model).toBe('gemini-9-custom-test');
  });

  it('normalizes the casing of a stored model ID before sending the request', async () => {
    getDefaultStore().set(settingsAtom, { ...defaultSettings, geminiModel: ' GEMINI-3.8-FLASH ' });

    await getSummary('Historical letter', 'de', 'detailed');

    expect(generateContentMock.mock.calls[0]?.[0]?.model).toBe('gemini-3.8-flash');
  });

  it.each([42, null, {}, 'bad id'])(
    'falls back to the default for the stored value %j',
    async (stored) => {
      getDefaultStore().set(settingsAtom, {
        ...defaultSettings,
        geminiModel: stored as unknown as string,
      });

      await getSummary('Historical letter', 'de', 'detailed');

      expect(generateContentMock.mock.calls[0]?.[0]?.model).toBe('gemini-3.8-flash');
    },
  );
});
