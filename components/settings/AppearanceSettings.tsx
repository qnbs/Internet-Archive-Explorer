import { useAtom, useAtomValue } from 'jotai';
import { BookOpen, Monitor, Moon, Sun } from 'lucide-react';
import type React from 'react';
import { ChoiceField } from '@/components/ui/ChoiceField';
import { Options } from '@/components/ui/Options';
import { useLanguage } from '@/hooks/useLanguage';
import { browserLanguageAtom, languagePreferenceAtom } from '@/store/i18n';
import { themeAtom } from '@/store/settings';
import type { AccentColor, LanguagePreference } from '@/types';
import { ACCENT_COLORS } from '@/utils/accentColors';
import { OptionsSetting, useSetting } from './controls';
import { SettingRow } from './SettingRow';

const THEMES = [
  { value: 'system', Icon: Monitor },
  { value: 'light', Icon: Sun },
  { value: 'dark', Icon: Moon },
  { value: 'sepia', Icon: BookOpen },
] as const;

const ThemeSetting: React.FC = () => {
  const { t } = useLanguage();
  const [theme, setTheme] = useAtom(themeAtom);
  return (
    <SettingRow id="theme">
      {(labels) => (
        <Options
          value={theme}
          options={THEMES.map(({ value, Icon }) => ({
            value,
            label: t(`settings:ui.themes.${value}`),
            icon: <Icon className="h-5 w-5" aria-hidden />,
          }))}
          onPick={setTheme}
          labels={labels}
        />
      )}
    </SettingRow>
  );
};

const ACCENTS: readonly AccentColor[] = ['petrol', 'cyan', 'emerald', 'rose', 'violet'];

const AccentSetting: React.FC = () => {
  const { t } = useLanguage();
  const [accent, setAccent] = useSetting('accentColor');
  return (
    <SettingRow id="accentColor">
      {(labels) => (
        <div role="group" className="flex flex-wrap gap-3" {...labels}>
          {ACCENTS.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setAccent(name)}
              className={`h-11 w-11 rounded-md focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-board ${
                accent === name ? 'ring-[3px] ring-ink ring-offset-2 ring-offset-page' : ''
              }`}
              style={{ backgroundColor: ACCENT_COLORS[name][5] }}
              aria-label={t(`settings:ui.accents.${name}`)}
              aria-pressed={accent === name}
            />
          ))}
        </div>
      )}
    </SettingRow>
  );
};

const ScrollbarSetting: React.FC = () => {
  const [color, setColor] = useSetting('scrollbarColor');
  return (
    <SettingRow id="scrollbarColor" isInline>
      {(labels) => (
        <input
          type="color"
          value={color}
          onChange={(event) => setColor(event.target.value)}
          className="h-11 w-14 cursor-pointer rounded-md border-2 border-edge bg-field p-1 hover:border-board focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-board"
          {...labels}
        />
      )}
    </SettingRow>
  );
};

const LanguageSetting: React.FC = () => {
  const { t } = useLanguage();
  const [preference, setPreference] = useAtom(languagePreferenceAtom);
  const detected = useAtomValue(browserLanguageAtom);
  return (
    <SettingRow id="language">
      {(labels) => (
        <ChoiceField
          compact
          value={preference}
          options={[
            {
              value: 'system',
              label: t('settings:ui.languageSystem', {
                language: t(`settings:ui.languages.${detected}`),
              }),
            },
            { value: 'de', label: t('settings:ui.languages.de') },
            { value: 'en', label: t('settings:ui.languages.en') },
          ]}
          onPick={(next) => setPreference(next as LanguagePreference)}
          {...labels}
        />
      )}
    </SettingRow>
  );
};

export const AppearanceSettings: React.FC = () => {
  const { t } = useLanguage();
  return (
    <>
      <ThemeSetting />
      <OptionsSetting
        id="layoutDensity"
        options={(['comfortable', 'compact'] as const).map((value) => ({
          value,
          label: t(`settings:ui.densities.${value}`),
        }))}
      />
      <AccentSetting />
      <ScrollbarSetting />
      <LanguageSetting />
    </>
  );
};
