import { createStore } from 'jotai';
import { expect, it } from 'vitest';
import { defaultSettings, setSettingAtom, settingsAtom } from '@/store/settings';
import { parseBackupJson } from '@/types/backupSchemas';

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
