import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getDefaultStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CommandPalette } from '@/components/CommandPalette';
import { AREA_GROUPS } from '@/components/navigation/areas';
import commandPalette from '@/locales/de/commandPalette.json';
import settings from '@/locales/de/settings.json';
import sideMenu from '@/locales/de/sideMenu.json';
import { activeViewAtom } from '@/store/app';
import { languageAtom } from '@/store/i18n';
import { deferredPromptAtom } from '@/store/pwa';
import { searchQueryAtom } from '@/store/search';
import { themeAtom } from '@/store/settings';
import { foundSettingAtom, settingsFocusSectionAtom } from '@/store/settingsNavigation';

const { addToast, texts } = vi.hoisted(() => ({
  addToast: vi.fn(),
  texts: {} as Record<string, unknown>,
}));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => ({ addToast }) }));
// The real texts, because the search is only as good as they are.
vi.mock('@/hooks/useLanguage', async () => {
  const { useAtom } = await import('jotai');
  const i18n = await import('@/store/i18n');
  const t = (key: string, values: Record<string, unknown> = {}) => {
    const found = key.split(/[:.]/).reduce<unknown>((part, name) => {
      return (part as Record<string, unknown> | undefined)?.[name];
    }, texts);
    return String(found ?? key).replace(/{{(\w+)}}/g, (_, name) => String(values[name]));
  };
  return {
    useLanguage: () => {
      const [language, setLanguage] = useAtom(i18n.languageAtom);
      return { t, language, setLanguage };
    },
  };
});
Object.assign(texts, { commandPalette, settings, sideMenu });

const store = getDefaultStore();
const onClose = vi.fn();
const open = () => {
  render(<CommandPalette onClose={onClose} />);
  const field = screen.getByRole('combobox');
  const names = () =>
    screen
      .getAllByRole('option')
      .map((option) => option.querySelector('.font-semibold')?.textContent);
  return { user: userEvent.setup(), field, names };
};

describe('CommandPalette', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
    store.set(activeViewAtom, 'explore');
    store.set(themeAtom, 'light');
    store.set(languageAtom, 'de');
    store.set(deferredPromptAtom, null);
  });
  afterEach(cleanup);

  it('names every area of the menu once, and what it can do', () => {
    const { names } = open();
    const areas = AREA_GROUPS.flatMap((group) => group.areas);
    expect(screen.getByRole('dialog', { name: 'Bereiche und Befehle' })).toBeTruthy();
    expect(names().slice(0, areas.length)).toEqual(
      areas.map(({ label }) => (sideMenu as unknown as Record<string, string>)[label]),
    );
    expect(names()).not.toContain('Helles Design');
    expect(names().some((name) => !name || /[:{]/.test(name))).toBe(false);
  });

  it.each([
    ['sprache', 'Sprache'],
    ['Bücher', 'Bücher'],
    ['bucher', 'Bücher'],
    ['einst', 'Einstellungen'],
    ['nacht', 'Dunkles Design'],
    ['spiele', 'Rec Room'],
    ['wayback', 'Web-Archiv'],
    ['fav', 'Meine Bibliothek'],
  ])('puts the best match for "%s" first', async (typed, best) => {
    const { user, field, names } = open();
    await user.type(field, typed);
    expect(names()[0]).toBe(best);
    expect(screen.getAllByRole('option')[0].getAttribute('aria-selected')).toBe('true');
  });

  it('opens an area with the keyboard and closes', async () => {
    const { user, field } = open();
    await user.type(field, 'filme{Enter}');
    expect(store.get(activeViewAtom)).toBe('movies');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('leads to one setting', async () => {
    const { user, field } = open();
    await user.type(field, 'schriftgr{Enter}');
    expect(store.get(activeViewAtom)).toBe('settings');
    expect(store.get(settingsFocusSectionAtom)).toBe('accessibility');
    expect(store.get(foundSettingAtom)).toBe('fontSize');
  });

  it('searches the archive for everything else', async () => {
    const { user, field, names } = open();
    await user.type(field, 'Buster Keaton');
    expect(names()).toEqual(['„Buster Keaton“ im Internet Archive suchen']);
    await user.keyboard('{Enter}');
    expect(store.get(searchQueryAtom)).toBe('Buster Keaton');
    expect(store.get(activeViewAtom)).toBe('explore');
  });

  it('changes theme and language', async () => {
    const { user } = open();
    await user.click(screen.getByText('Sepia-Design'));
    expect(store.get(themeAtom)).toBe('sepia');
    await user.click(screen.getByText('Switch to English'));
    expect(store.get(languageAtom)).toBe('en');
  });

  it('copies the address of the page, not of the palette', async () => {
    window.history.replaceState(null, '', '/?view=audio&modal=commandPalette');
    const { user } = open();
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    await user.click(screen.getByText('Link zu dieser Seite kopieren'));
    expect(write).toHaveBeenCalledWith(expect.stringMatching(/\/\?view=audio$/));
    await vi.waitFor(() => expect(addToast).toHaveBeenCalledWith('Link kopiert', 'success'));
    write.mockRejectedValue(new Error('denied'));
    await user.click(screen.getByText('Link zu dieser Seite kopieren'));
    await vi.waitFor(() =>
      expect(addToast).toHaveBeenLastCalledWith(commandPalette.copyFailed, 'error'),
    );
  });

  it('offers the installation only while the browser does', async () => {
    const prompt = vi.fn().mockResolvedValue(undefined);
    store.set(deferredPromptAtom, { prompt } as never);
    const { user } = open();
    const list = within(screen.getByRole('listbox'));
    await user.click(list.getByText('App installieren'));
    expect(prompt).toHaveBeenCalledOnce();
    expect(list.queryByText('App installieren')).toBeNull();
  });
});
