import { useAtom, useSetAtom } from 'jotai';
import type React from 'react';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { AccessibilitySettings } from '@/components/settings/AccessibilitySettings';
import { AiSettings } from '@/components/settings/AiSettings';
import { AppearanceSettings } from '@/components/settings/AppearanceSettings';
import { ContentSettings } from '@/components/settings/ContentSettings';
import { DataSettings } from '@/components/settings/DataSettings';
import { SearchSettings } from '@/components/settings/SearchSettings';
import { SettingsNav } from '@/components/settings/SettingsNav';
import { SettingsResults } from '@/components/settings/SettingsResults';
import { LabelHeading } from '@/components/shelf/LabelHeading';
import { ShelfPicker } from '@/components/shelf/ShelfNav';
import { SearchField } from '@/components/ui/SearchField';
import { useLanguage } from '@/hooks/useLanguage';
import { useMediaQuery, WIDE_LAYOUT } from '@/hooks/useMediaQuery';
import {
  foundSettingAtom,
  type SettingsSection,
  settingsFocusSectionAtom,
} from '@/store/settingsNavigation';
import type { ConfirmationOptions } from '@/types';

interface SettingsViewProps {
  showConfirmation: (options: ConfirmationOptions) => void;
}

const PANELS: Readonly<Record<SettingsSection, React.FC<SettingsViewProps>>> = {
  ui: AppearanceSettings,
  accessibility: AccessibilitySettings,
  search: SearchSettings,
  content: ContentSettings,
  ai: AiSettings,
  data: DataSettings,
};

/** The open section. Another view can ask for one, and so can the search. */
const useSection = () => {
  const [section, setSection] = useState<SettingsSection>('ui');
  const [asked, setAsked] = useAtom(settingsFocusSectionAtom);
  const setFound = useSetAtom(foundSettingAtom);
  const [query, setQuery] = useState('');
  useEffect(() => {
    if (!asked) return;
    setSection(asked);
    setQuery('');
    setAsked(null);
  }, [asked, setAsked]);
  // The mark on a found setting belongs to this visit.
  useEffect(() => () => setFound(null), [setFound]);
  return { section, setSection, setFound, query, setQuery };
};

const SettingsView: React.FC<SettingsViewProps> = ({ showConfirmation }) => {
  const { t } = useLanguage();
  const isWide = useMediaQuery(WIDE_LAYOUT);
  const { section, setSection, setFound, query, setQuery } = useSection();
  const isSearching = query.trim() !== '';
  const Panel = PANELS[section];
  const name = t(`settings:sections.${section}`);

  const open = (next: SettingsSection) => {
    setFound(null);
    setQuery('');
    setSection(next);
  };

  const search = (next: string) => {
    setFound(null);
    setQuery(next);
  };

  return (
    <div className="space-y-6 pt-2 animate-page-fade-in motion-reduce:animate-none">
      <header className="flex items-center gap-3">
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-label text-label-ink shadow-[inset_0_-3px_0_rgb(var(--stripe))]">
          <Icon name="settings" className="h-6 w-6" />
        </span>
        <h1 className="min-w-0 text-2xl font-bold text-ink sm:text-3xl">{t('settings:title')}</h1>
      </header>
      <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
        <div className="shrink-0 space-y-3 lg:w-64">
          <SearchField label={t('settings:find.label')} query={query} onChange={search} />
          {isWide ? (
            <SettingsNav active={isSearching ? null : section} onPick={open} />
          ) : (
            !isSearching && (
              <ShelfPicker
                label={t('settings:sectionNamed', { name })}
                title={t('settings:sectionsLabel')}
              >
                {(close) => (
                  <SettingsNav
                    active={section}
                    onPick={(next) => {
                      open(next);
                      close();
                    }}
                  />
                )}
              </ShelfPicker>
            )
          )}
        </div>
        <section className="min-w-0 max-w-4xl flex-1">
          <div className="flex border-b-[3px] border-board">
            <LabelHeading>{isSearching ? t('settings:find.title') : name}</LabelHeading>
          </div>
          {isSearching ? (
            <SettingsResults
              query={query}
              onPick={(setting) => {
                open(setting.section);
                setFound(setting.id);
              }}
            />
          ) : (
            <Panel showConfirmation={showConfirmation} />
          )}
        </section>
      </div>
    </div>
  );
};

export default SettingsView;
