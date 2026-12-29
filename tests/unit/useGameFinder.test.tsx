import { act, renderHook, waitFor } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useGameFinder } from '@/hooks/useGameFinder';
import { searchArchive } from '@/services/archiveService';
import { defaultSettings, settingsAtom } from '@/store/settings';

const fetchMock = vi.fn<typeof fetch>();

vi.mock('@/services/archiveService', () => ({ searchArchive: vi.fn() }));

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ t: (key: string) => key, language: 'en' }),
}));

beforeEach(() => {
  sessionStorage.setItem('gemini_api_key', `AIza${'0'.repeat(35)}`);
  vi.mocked(searchArchive).mockResolvedValue({
    response: { numFound: 1, start: 0, docs: [{ identifier: 'game-1', title: 'Game 1' }] },
  } as unknown as Awaited<ReturnType<typeof searchArchive>>);
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockResolvedValue(
    Response.json({
      candidates: [{ content: { parts: [{ text: '{"recommendations":["game-1"]}' }] } }],
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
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
  expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/gemini-9-custom-test:');
});

it('does not blame the AI when the archive is out of reach', async () => {
  vi.mocked(searchArchive).mockRejectedValue(new Error('offline'));
  const { result } = renderHook(() => useGameFinder());
  await act(async () => {
    result.current.setQuery('platformer');
  });
  await act(async () => {
    await result.current.findGames();
  });
  await waitFor(() => expect(result.current.error).toBe('common:error'));
});

it('does not pay twice when only the archive failed', async () => {
  const answer = {
    response: { numFound: 1, start: 0, docs: [{ identifier: 'game-1', title: 'Game 1' }] },
  } as unknown as Awaited<ReturnType<typeof searchArchive>>;
  vi.mocked(searchArchive)
    .mockReset()
    .mockResolvedValueOnce(answer)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue(answer);
  fetchMock.mockClear();
  const { result } = renderHook(() => useGameFinder());
  act(() => result.current.setQuery('platformer'));
  act(() => result.current.findGames());
  await waitFor(() => expect(result.current.error).toBe('common:error'));

  act(() => result.current.findGames());
  await waitFor(() => expect(result.current.suggestions).toHaveLength(1));
  expect(result.current.error).toBeNull();
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it('stops the request when people cancel or leave', async () => {
  const signals: (AbortSignal | null | undefined)[] = [];
  fetchMock.mockImplementation((_url, init) => {
    signals.push(init?.signal);
    return new Promise(() => undefined);
  });
  const { result, unmount } = renderHook(() => useGameFinder());
  act(() => result.current.setQuery('platformer'));
  act(() => result.current.findGames());
  await waitFor(() => expect(signals).toHaveLength(1));
  act(() => result.current.cancel());
  expect(signals[0]?.aborted).toBe(true);
  expect(result.current.isLoading).toBe(false);

  act(() => result.current.findGames());
  await waitFor(() => expect(signals).toHaveLength(2));
  unmount();
  expect(signals[1]?.aborted).toBe(true);
});
