import { act, renderHook, waitFor } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useGameFinder } from '@/hooks/useGameFinder';
import { searchArchive } from '@/services/archiveService';
import { defaultSettings, settingsAtom } from '@/store/settings';

const generateContentMock = vi.fn();

vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    models = { generateContent: generateContentMock };
  },
  Type: { OBJECT: 'OBJECT', STRING: 'STRING', ARRAY: 'ARRAY' },
}));

vi.mock('@/services/archiveService', () => ({ searchArchive: vi.fn() }));

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ t: (key: string) => key, language: 'en' }),
}));

beforeEach(() => {
  sessionStorage.setItem('gemini_api_key', `AIza${'0'.repeat(35)}`);
  vi.mocked(searchArchive).mockResolvedValue({
    response: { numFound: 1, start: 0, docs: [{ identifier: 'game-1', title: 'Game 1' }] },
  } as unknown as Awaited<ReturnType<typeof searchArchive>>);
  generateContentMock.mockResolvedValue({ text: '{"recommendations":["game-1"]}' });
});

afterEach(() => {
  sessionStorage.clear();
  getDefaultStore().set(settingsAtom, defaultSettings);
});

it('asks the model chosen in the settings for game suggestions', async () => {
  getDefaultStore().set(settingsAtom, { ...defaultSettings, geminiModel: 'gemini-9-custom-test' });
  const { result } = renderHook(() => useGameFinder());
  await act(async () => {
    result.current.setQuery('platformer');
  });
  await act(async () => {
    await result.current.findGames();
  });

  await waitFor(() => expect(result.current.suggestions).toHaveLength(1));
  expect(generateContentMock.mock.calls[0]?.[0]?.model).toBe('gemini-9-custom-test');
});
