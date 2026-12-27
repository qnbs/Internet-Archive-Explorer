import { useAtom, useAtomValue } from 'jotai';
import React, { useMemo } from 'react';
import {
  AudioIcon,
  BrainIcon,
  CheckIcon,
  CompassIcon,
  DownloadIcon,
  HelpIcon,
  ImageIcon,
  JoystickIcon,
  LanguageIcon,
  MoonIcon,
  MovieIcon,
  SettingsIcon,
  StarIcon,
  SunIcon,
} from '@/components/Icons';
import { Icon } from '@/components/icons/Icon';
import { languageAtom } from '@/store/i18n';
import { deferredPromptAtom, isAppInstalledAtom } from '@/store/pwa';
import { resolvedThemeAtom, themeAtom } from '@/store/settings';
import type { Command, CommandTranslateFn, NavCommandSpec, View } from '@/types';
import { useLanguage } from './useLanguage';

interface CommandActions {
  navigateTo: (view: View) => void;
  globalSearch: (query: string) => void;
  onClosePalette: () => void;
}

const ICON_CLASS = 'w-5 h-5 text-gray-400';

const NAV_COMMAND_SPECS: readonly NavCommandSpec[] = [
  {
    id: 'nav-explore',
    labelKey: 'sideMenu:explore',
    descKey: 'commandPalette:nav.exploreDesc',
    icon: CompassIcon,
    view: 'explore',
    keywords: 'home main discover search',
  },
  {
    id: 'nav-library',
    labelKey: 'sideMenu:library',
    descKey: 'commandPalette:nav.libraryDesc',
    icon: StarIcon,
    view: 'library',
    keywords: 'saved bookmarks favorites',
  },
  {
    id: 'nav-books',
    labelKey: 'sideMenu:books',
    descKey: 'commandPalette:nav.booksDesc',
    areaIcon: 'books',
    view: 'books',
    keywords: 'books texts literature reading bücher lesen',
  },
  {
    id: 'nav-scriptorium',
    labelKey: 'sideMenu:scriptorium',
    descKey: 'commandPalette:nav.scriptoriumDesc',
    areaIcon: 'scriptorium',
    view: 'scriptorium',
    keywords: 'scriptorium workspace worksets notes research',
  },
  {
    id: 'nav-videothek',
    labelKey: 'sideMenu:videothek',
    descKey: 'commandPalette:nav.videothekDesc',
    icon: MovieIcon,
    view: 'movies',
    keywords: 'video film',
  },
  {
    id: 'nav-audiothek',
    labelKey: 'sideMenu:audiothek',
    descKey: 'commandPalette:nav.audiothekDesc',
    icon: AudioIcon,
    view: 'audio',
    keywords: 'music sound',
  },
  {
    id: 'nav-images',
    labelKey: 'sideMenu:imagesHub',
    descKey: 'commandPalette:nav.imagesDesc',
    icon: ImageIcon,
    view: 'image',
    keywords: 'pictures photos',
  },
  {
    id: 'nav-recroom',
    labelKey: 'sideMenu:recRoom',
    descKey: 'commandPalette:nav.recroomDesc',
    icon: JoystickIcon,
    view: 'recroom',
    keywords: 'games software dos',
  },
  {
    id: 'nav-ai-archive',
    labelKey: 'sideMenu:aiArchive',
    descKey: 'commandPalette:nav.aiArchiveDesc',
    icon: BrainIcon,
    view: 'aiArchive',
    keywords: 'ai artificial intelligence generations',
  },
  {
    id: 'nav-webarchive',
    labelKey: 'sideMenu:webArchive',
    descKey: 'commandPalette:nav.webArchiveDesc',
    areaIcon: 'web',
    externalUrl: 'https://web.archive.org/',
    keywords: 'wayback machine websites history',
  },
  {
    id: 'nav-settings',
    labelKey: 'sideMenu:settings',
    descKey: 'commandPalette:nav.settingsDesc',
    icon: SettingsIcon,
    view: 'settings',
    keywords: 'options config',
  },
  {
    id: 'nav-help',
    labelKey: 'sideMenu:help',
    descKey: 'commandPalette:nav.helpDesc',
    icon: HelpIcon,
    view: 'help',
    keywords: 'faq support',
  },
];

const renderNavIcon = (spec: NavCommandSpec): React.ReactNode => {
  if (spec.areaIcon) {
    return React.createElement(Icon, { name: spec.areaIcon, className: ICON_CLASS });
  }
  return spec.icon ? React.createElement(spec.icon, { className: ICON_CLASS }) : undefined;
};

const buildNavigationCommands = (
  t: CommandTranslateFn,
  navigateTo: (view: View) => void,
): Command[] => {
  const section = t('commandPalette:sections.navigation');
  return NAV_COMMAND_SPECS.map((spec) => ({
    id: spec.id,
    section,
    label: t(spec.labelKey),
    description: t(spec.descKey),
    icon: renderNavIcon(spec),
    action: () => {
      if (spec.externalUrl) {
        window.open(spec.externalUrl, '_blank', 'noopener,noreferrer');
      } else if (spec.view) {
        navigateTo(spec.view);
      }
    },
    keywords: spec.keywords,
  }));
};

export const useCommands = (actions: CommandActions): Command[] => {
  const { t } = useLanguage();
  const [, setTheme] = useAtom(themeAtom);
  const [language, setLanguage] = useAtom(languageAtom);
  const resolvedTheme = useAtomValue(resolvedThemeAtom);
  const [deferredPrompt, setDeferredPrompt] = useAtom(deferredPromptAtom);
  const isAppInstalled = useAtomValue(isAppInstalledAtom);

  const commands = useMemo(() => {
    const navigationCommands = buildNavigationCommands(t, actions.navigateTo);

    const actionCommands: Command[] = [
      {
        id: 'action-theme',
        section: t('commandPalette:sections.actions'),
        label: t('commandPalette:actions.toggleTheme'),
        description: t('commandPalette:actions.toggleThemeDesc'),
        icon:
          resolvedTheme === 'dark'
            ? React.createElement(SunIcon, { className: ICON_CLASS })
            : React.createElement(MoonIcon, { className: ICON_CLASS }),
        action: () => setTheme(resolvedTheme === 'light' ? 'dark' : 'light'),
        keywords: 'dark light mode appearance',
      },
      {
        id: 'action-language',
        section: t('commandPalette:sections.actions'),
        label: t('commandPalette:actions.toggleLanguage'),
        description: t('commandPalette:actions.toggleLanguageDesc'),
        icon: React.createElement(LanguageIcon, { className: ICON_CLASS }),
        action: () => setLanguage(language === 'en' ? 'de' : 'en'),
        keywords: 'german english sprache',
      },
    ];

    const appCommands: Command[] = [];
    if (isAppInstalled) {
      appCommands.push({
        id: 'pwa-installed',
        section: t('commandPalette:sections.app'),
        label: t('settings:data.installedButton'),
        description: t('commandPalette:actions.appInstalledDesc'),
        icon: React.createElement(CheckIcon, { className: ICON_CLASS }),
        action: () => {
          /* no-op */
        },
        keywords: 'pwa install installed application',
      });
    } else if (deferredPrompt) {
      appCommands.push({
        id: 'pwa-install',
        section: t('commandPalette:sections.app'),
        label: t('settings:data.installButton'),
        description: t('commandPalette:actions.installAppDesc'),
        icon: React.createElement(DownloadIcon, { className: ICON_CLASS }),
        action: () => {
          deferredPrompt.prompt();
          setDeferredPrompt(null);
          actions.onClosePalette();
        },
        keywords: 'pwa install application download',
      });
    }

    return [...navigationCommands, ...actionCommands, ...appCommands];
  }, [
    t,
    resolvedTheme,
    language,
    actions,
    setTheme,
    setLanguage,
    isAppInstalled,
    deferredPrompt,
    setDeferredPrompt,
  ]);

  return commands;
};
