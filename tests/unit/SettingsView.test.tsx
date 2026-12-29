import { readFileSync } from 'node:fs';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SettingsView from '@/pages/SettingsView';
import { defaultSettings, settingsAtom } from '@/store/settings';
import { settingsFocusSectionAtom } from '@/store/settingsNavigation';
import type { ConfirmationOptions } from '@/types';
import { ALL_SETTINGS, findSettings } from '@/utils/settingsIndex';

type Texts = { [key: string]: string | Texts };
const TEXTS: Record<string, Texts> = Object.fromEntries(
  ['de', 'en'].map((language) => [
    language,
    JSON.parse(readFileSync(`locales/${language}/settings.json`, 'utf8')),
  ]),
);
const read = (language: string, key: string): string | undefined => {
  let place: string | Texts | undefined = TEXTS[language];
  for (const part of key.split(':')[1].split('.')) {
    place = typeof place === 'object' ? place[part] : undefined;
  }
  return typeof place === 'string' ? place : undefined;
};
const german = (key: string, values: Record<string, unknown> = {}) =>
  (key.startsWith('settings:') ? (read('de', key) ?? key) : key).replace(/{{(\w+)}}/g, (_, name) =>
    String(values[name]),
  );

const addToast = vi.fn();
const importData = vi.fn();
vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ t: german, language: 'de' }) }));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => ({ addToast }) }));
vi.mock('@/services/dataService', () => ({
  exportAllData: () => '{}',
  importData: (text: string) => importData(text),
}));
vi.mock('@/services/cacheService', () => ({
  getCacheStats: async () => ({ metadataCount: 1, searchCount: 0, hubTrendingCount: 0 }),
  clearAllCaches: async () => undefined,
}));

const store = getDefaultStore();
const confirm = vi.fn<(options: ConfirmationOptions) => void>();
const open = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SettingsView showConfirmation={confirm} />
    </QueryClientProvider>,
  );
const searchFor = (words: string) =>
  fireEvent.change(screen.getByRole('searchbox', { name: 'Einstellung suchen' }), {
    target: { value: words },
  });

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  Element.prototype.scrollIntoView = vi.fn();
  vi.clearAllMocks();
  store.set(settingsAtom, defaultSettings);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('the list of settings', () => {
  it.each(['de', 'en'])('has a name, an explanation and other words for each in %s', (language) => {
    const missing = ALL_SETTINGS.flatMap(({ id, section }) =>
      [`settings:${section}.${id}`, `settings:${section}.${id}Desc`, `settings:words.${id}`].filter(
        (key) => !read(language, key),
      ),
    );
    expect(missing).toEqual([]);
  });

  it.each(['gemini', 'openrouter'])('is complete with %s', (aiProvider) => {
    store.set(settingsAtom, { ...defaultSettings, aiProvider });
    const { container } = open();
    const shown = new Set<string>();
    const sections = ['Aussehen', 'Barrierefreiheit', 'Suche', 'Start und Funde'];
    for (const name of [...sections, 'KI-Funktionen', 'Daten und App']) {
      fireEvent.click(screen.getByRole('button', { name }));
      container
        .querySelectorAll<HTMLElement>('[data-setting]')
        .forEach((row) => shown.add(String(row.dataset.setting)));
    }
    const expected = findSettings('', aiProvider, german).map(({ id }) => id as string);
    expect([...shown].sort()).toEqual(expected.sort());
  });
});

describe('searching for a setting', () => {
  it.each([
    ['nachtmodus', 'Design'],
    ['Backup', 'Sicherung speichern'],
    ['API Key', 'Gemini-Schlüssel'],
    ['schriftgrosse', 'Schriftgröße'],
  ])('finds "%s" in every section', (words, name) => {
    open();
    searchFor(words);
    expect(screen.getByRole('button', { name: new RegExp(`^${name}`) })).toBeTruthy();
  });

  it('opens the section and puts the focus on the control', () => {
    open();
    searchFor('kontrast');
    fireEvent.click(screen.getByRole('button', { name: /^Hoher Kontrast/ }));
    const control = screen.getByRole('checkbox', { name: 'Hoher Kontrast' });
    expect(document.activeElement).toBe(control);
    expect(screen.getByRole('heading', { level: 2, name: 'Barrierefreiheit' })).toBeTruthy();
    fireEvent.click(control);
    expect(store.get(settingsAtom).highContrastMode).toBe(true);
  });

  it('does not offer what the chosen provider does not have, and says if nothing fits', () => {
    store.set(settingsAtom, { ...defaultSettings, aiProvider: 'openrouter' });
    open();
    searchFor('gemini-schlüssel');
    expect(screen.queryByRole('button', { name: /^Gemini-Schlüssel/ })).toBeNull();
    expect(screen.getByRole('status').textContent).toContain('Keine Einstellung');
  });
});

describe('the settings view', () => {
  it('names a provider from elsewhere as unavailable until another one is picked', () => {
    store.set(settingsAtom, { ...defaultSettings, aiProvider: 'from-a-backup' });
    store.set(settingsFocusSectionAtom, 'ai');
    open();
    const field = () => document.getElementById('ai-provider') as HTMLButtonElement;
    const unavailable = german('settings:provider.unsupported');
    expect(field().textContent).toBe(unavailable);
    fireEvent.click(field());
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByRole<HTMLButtonElement>('button', { name: unavailable }).disabled).toBe(
      true,
    );
    fireEvent.click(dialog.getByRole('button', { name: 'OpenRouter' }));
    expect(store.get(settingsAtom).aiProvider).toBe('openrouter');
    expect(field().textContent).toBe('OpenRouter');
  });

  it('shows a switch that was never stored as off, just as the app treats it', () => {
    const { enableAiFeatures, ...older } = defaultSettings;
    store.set(settingsAtom, older as typeof defaultSettings);
    store.set(settingsFocusSectionAtom, 'ai');
    open();
    const control = () =>
      screen.getByRole<HTMLInputElement>('checkbox', { name: 'KI-Funktionen aktivieren' });
    expect(enableAiFeatures).toBe(true);
    expect(control().checked).toBe(false);
    fireEvent.click(control());
    expect(control().checked).toBe(true);
    expect(store.get(settingsAtom).enableAiFeatures).toBe(true);
  });

  it('leaves the main landmark to the app', () => {
    const { container } = open();
    expect(container.querySelector('main')).toBeNull();
  });

  it('opens the section that another view asked for', () => {
    store.set(settingsFocusSectionAtom, 'ai');
    open();
    expect(screen.getByRole('heading', { level: 2, name: 'KI-Funktionen' })).toBeTruthy();
    expect(store.get(settingsFocusSectionAtom)).toBeNull();
  });

  it('keeps resetting apart from deleting, and names what gets deleted', () => {
    store.set(settingsFocusSectionAtom, 'data');
    open();
    const group = screen.getByRole('heading', { name: 'Für immer löschen' }).closest('section');
    const names = within(group as HTMLElement)
      .getAllByRole('button')
      .map(({ textContent }) => textContent);
    expect(names).toEqual([
      'Bibliothek löschen',
      'Scriptorium löschen',
      'KI-Archiv löschen',
      'Suchverlauf löschen',
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Zurücksetzen' }));
    expect(confirm).toHaveBeenLastCalledWith(
      expect.objectContaining({ title: 'Einstellungen zurücksetzen?' }),
    );
  });

  it('tells in the chosen language that a file is no backup', async () => {
    importData.mockImplementation(() => {
      throw new Error('Invalid backup file. Data failed validation.');
    });
    store.set(settingsFocusSectionAtom, 'data');
    open();
    const file = new File(['{}'], 'wrong.json', { type: 'application/json' });
    Object.defineProperty(file, 'text', { value: async () => '{}' });
    fireEvent.change(screen.getByLabelText('Datei wählen', { selector: 'input' }), {
      target: { files: [file] },
    });
    await waitFor(() => expect(confirm).toHaveBeenCalled());
    confirm.mock.lastCall?.[0].onConfirm();
    expect(addToast).toHaveBeenCalledWith(expect.stringContaining('keine Sicherung'), 'error');
  });
});
