import { useAtomValue, useSetAtom, useStore } from 'jotai';
import { BookOpen, Download, Languages, Link, Monitor, Moon, Sun } from 'lucide-react';
import type React from 'react';
import { Icon } from '@/components/icons/Icon';
import { AREA_GROUPS } from '@/components/navigation/areas';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import { activeViewAtom } from '@/store/app';
import { deferredPromptAtom } from '@/store/pwa';
import { settingsAtom, themeAtom } from '@/store/settings';
import { foundSettingAtom, settingsFocusSectionAtom } from '@/store/settingsNavigation';
import type { Theme } from '@/types';
import type { PaletteCommand } from '@/utils/findCommands';
import { findSettings } from '@/utils/settingsIndex';

const THEMES: readonly { theme: Theme; Glyph: React.ElementType }[] = [
  { theme: 'light', Glyph: Sun },
  { theme: 'dark', Glyph: Moon },
  { theme: 'sepia', Glyph: BookOpen },
  { theme: 'system', Glyph: Monitor },
];

/** The address of the page below the palette. */
const pageAddress = (): string => {
  const address = new URL(window.location.href);
  address.searchParams.delete('modal');
  return address.href;
};

const useAreaCommands = (): PaletteCommand[] => {
  const { t } = useLanguage();
  const setActiveView = useSetAtom(activeViewAtom);
  return AREA_GROUPS.flatMap(({ areas }) => areas).map(({ view, icon, label }) => ({
    id: `area-${view}`,
    group: 'areas',
    icon: <Icon name={icon} />,
    label: t(`sideMenu:${label}`),
    hint: t(`commandPalette:areas.${view}`),
    words: t(`commandPalette:words.${view}`),
    run: () => setActiveView(view),
  }));
};

const useActionCommands = (): PaletteCommand[] => {
  const { t, language, setLanguage } = useLanguage();
  const { addToast } = useToast();
  const store = useStore();
  const theme = useAtomValue(themeAtom);
  const installPrompt = useAtomValue(deferredPromptAtom);

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(pageAddress());
      addToast(t('commandPalette:copied'), 'success');
    } catch {
      addToast(t('commandPalette:copyFailed'), 'error');
    }
  };
  const command = (
    id: string,
    Glyph: React.ElementType,
    run: PaletteCommand['run'],
  ): PaletteCommand => ({
    id,
    group: 'actions',
    icon: <Glyph />,
    label: t(`commandPalette:actions.${id}`),
    hint: t(`commandPalette:actions.${id}Desc`),
    words: t(`commandPalette:words.${id}`),
    run,
  });
  return [
    ...THEMES.filter((other) => other.theme !== theme).map(({ theme: next, Glyph }) =>
      command(next, Glyph, () => store.set(themeAtom, next)),
    ),
    command('language', Languages, () => setLanguage(language === 'en' ? 'de' : 'en')),
    command('copyLink', Link, () => void copyAddress()),
    ...(installPrompt
      ? [
          command('install', Download, () => {
            void installPrompt.prompt();
            store.set(deferredPromptAtom, null);
          }),
        ]
      : []),
  ];
};

const useSettingCommands = (): PaletteCommand[] => {
  const { t } = useLanguage();
  const { aiProvider } = useAtomValue(settingsAtom);
  const setActiveView = useSetAtom(activeViewAtom);
  const askForSection = useSetAtom(settingsFocusSectionAtom);
  const setFound = useSetAtom(foundSettingAtom);
  return findSettings('', aiProvider ?? 'gemini', t).map(({ id, section }) => ({
    id: `setting-${id}`,
    group: 'settings',
    icon: <Icon name="settings" />,
    label: t(`settings:${section}.${id}`),
    hint: t('commandPalette:settingIn', { section: t(`settings:sections.${section}`) }),
    words: `${t(`settings:words.${id}`)} ${t(`settings:${section}.${id}Desc`)}`,
    run: () => {
      setActiveView('settings');
      askForSection(section);
      setFound(id);
    },
  }));
};

/** Everything the palette can do. The settings only show up in its search. */
export const useCommands = (): PaletteCommand[] => [
  ...useAreaCommands(),
  ...useActionCommands(),
  ...useSettingCommands(),
];
