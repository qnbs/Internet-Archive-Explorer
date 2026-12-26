import { createStore } from 'jotai';
import { expect, it } from 'vitest';
import { defaultSettings, setSettingAtom, settingsAtom } from '@/store/settings';
import { exportPreferences, parseBackupJson } from '@/types/backupSchemas';

it.each(['aiProvider', 'openRouterModel', 'geminiModel'] as const)(
  'does not transfer automatic analysis consent after changing %s',
  (key) => {
    const store = createStore();
    store.set(settingsAtom, { ...defaultSettings, autoRunEntityExtraction: true });
    store.set(setSettingAtom, {
      key,
      value: key === 'aiProvider' ? 'openrouter' : 'another-model',
    });
    expect(store.get(settingsAtom).autoRunEntityExtraction).toBe(false);
  },
);
it('restores a model choice without granting consent or accepting private settings', () => {
  const settings = {
    aiProvider: 'future',
    openRouterModel: 'studio/Test:free',
    apiKey: 'private',
    endpoint: 'https://example.invalid/',
    autoRunEntityExtraction: true,
  };
  const parsed = parseBackupJson(JSON.stringify({ version: 2, settings }));
  expect(parsed.settings).toEqual({
    aiProvider: 'future',
    openRouterModel: 'studio/Test:free',
    autoRunEntityExtraction: false,
  });
});

it('publishes the new OAuth-only readiness after sign-in and sign-out', async () => {
  const { getDefaultStore } = await import('jotai');
  const { aiReadyAtom } = await import('@/store/aiAccess');
  const { clearStoredOAuthToken, setStoredOAuthToken } = await import(
    '@/services/geminiAuthStorage'
  );
  const store = getDefaultStore();
  store.set(settingsAtom, defaultSettings);
  const stop = store.sub(aiReadyAtom, () => undefined);
  try {
    expect(store.get(aiReadyAtom)).toBe(false);
    setStoredOAuthToken('mock', 3600, 'test');
    expect(store.get(aiReadyAtom)).toBe(true);
    clearStoredOAuthToken();
    expect(store.get(aiReadyAtom)).toBe(false);
  } finally {
    stop();
    clearStoredOAuthToken();
  }
});

it('does not replace the active OpenRouter selection when a dormant Gemini field is malformed', () => {
  const route = { aiProvider: 'openrouter', openRouterModel: 'lab/Text:free' };
  expect(exportPreferences({ ...route, geminiModel: {} })).toEqual(route);
  expect(exportPreferences({ geminiModel: {} })).toEqual({ aiProvider: 'unavailable' });
});

it.each([
  { aiProvider: '' },
  { aiProvider: 'openrouter', openRouterModel: '' },
  { geminiModel: '' },
])('marks empty route fields as unavailable on export %#', (fields) => {
  expect(exportPreferences(fields)).toEqual({ aiProvider: 'unavailable' });
});
