import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import React, { useEffect, useId, useState } from 'react';
import { ApiKeyInput } from '@/components/ApiKeyInput';
import { GoogleLoginButton } from '@/components/GoogleLoginButton';
import {
  BookIcon,
  DownloadIcon,
  EyeIcon,
  ImageIcon,
  SearchIcon,
  SparklesIcon,
  TrashIcon,
  UploadIcon,
} from '@/components/Icons';
import { SORT_OPTIONS } from '@/components/search/filterOptions';
import { CacheManager } from '@/components/settings/CacheManager';
import { GeminiModelSelector } from '@/components/settings/GeminiModelSelector';
import { OpenRouterSettings } from '@/components/settings/OpenRouterSettings';
import { PWAInstallManager } from '@/components/settings/PWAInstallManager';
import { ThemeSelector } from '@/components/settings/ThemeSelector';
import { FIELD } from '@/components/ui/formStyles';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import { invalidateAiSession } from '@/services/ai/credentials';
import { disconnect as disconnectOpenRouter } from '@/services/ai/openrouter/connection';
import { discardOpenRouterAttempt } from '@/services/ai/openrouter/signIn';
import { exportAllData, importData } from '@/services/dataService';
import { defaultSettings } from '@/store/settings';
import type {
  AccentColor,
  AppSettings,
  ConfirmationOptions,
  LanguagePreference,
  View,
} from '@/types';
import { ACCENT_COLORS } from '@/utils/accentColors';
import { reloadPage } from '@/utils/leavePage';
import { logger } from '@/utils/logger';
import { resetAppOfflineCache } from '@/utils/pwaReset';
import {
  browserLanguageAtom,
  clearAIArchiveAtom,
  clearLibraryAtom,
  clearScriptoriumAtom,
  clearSearchHistoryAtom,
  languagePreferenceAtom,
  resetSettingsAtom,
  setSettingAtom,
  settingsAtom,
  settingsFocusSectionAtom,
} from '../store';

type SettingsSectionId = 'ui' | 'accessibility' | 'search' | 'content' | 'ai' | 'data';

// --- Reusable Setting Components ---

type SettingProps<K extends keyof AppSettings> = {
  settingKey: K;
  label: string;
  description: string;
  // FIX: Renamed 'children' to 'renderControl' to avoid JSX parser issues.
  renderControl: (
    value: AppSettings[K],
    onChange: (value: AppSettings[K]) => void,
    ariaProps: { 'aria-labelledby': string; 'aria-describedby': string },
  ) => React.ReactNode;
};

const SettingRow = <K extends keyof AppSettings>({
  settingKey,
  label,
  description,
  renderControl,
}: SettingProps<K>) => {
  const id = useId();
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;

  const settings = useAtomValue(settingsAtom);
  const setSetting = useSetAtom(setSettingAtom);
  const { addToast } = useToast();
  const { t } = useLanguage();

  // Settings stored before this one existed do not have it.
  const value = settings[settingKey] ?? defaultSettings[settingKey];
  const handleChange = (newValue: AppSettings[K]) => {
    setSetting({ key: settingKey, value: newValue });
    addToast(t('settings:saved'), 'success', 2000);
  };

  return (
    <div className="flex flex-col lg:flex-row gap-3 justify-between lg:items-start py-4 border-b border-line last:border-b-0">
      <div className="mb-2 sm:mb-0 max-w-md">
        <h4 id={labelId} className="font-semibold text-ink">
          {label}
        </h4>
        <p id={descriptionId} className="text-sm text-soft">
          {description}
        </p>
      </div>
      {/* FIX: Using 'renderControl' prop instead of 'children'. */}
      <div className="min-w-0 max-w-full mt-2 sm:mt-0">
        {renderControl(value, handleChange, {
          'aria-labelledby': labelId,
          'aria-describedby': descriptionId,
        })}
      </div>
    </div>
  );
};

const Toggle = ({
  value,
  onChange,
  ariaProps,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
  ariaProps: object;
}) => (
  <label className="relative inline-flex items-center cursor-pointer">
    <input
      type="checkbox"
      checked={value}
      onChange={(e) => onChange(e.target.checked)}
      className="sr-only peer"
      {...ariaProps}
    />
    <div className="w-11 h-6 bg-gray-200 dark:bg-gray-600 rounded-full peer peer-focus:ring-2 peer-focus:ring-accent-300 dark:peer-focus:ring-accent-800 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-500 peer-checked:bg-accent-600"></div>
  </label>
);

const Select = <T extends string>({
  value,
  onChange,
  options,
  ariaProps,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  ariaProps: object;
}) => (
  <select
    value={value}
    onChange={(e) => onChange(e.target.value as T)}
    className="bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md py-2 px-3 text-sm focus:ring-accent-500 focus:border-accent-500"
    {...ariaProps}
  >
    {options.map((opt) => (
      <option key={opt.value} value={opt.value}>
        {opt.label}
      </option>
    ))}
  </select>
);

const RadioGroup = <T extends string>({
  value,
  onChange,
  options,
  ariaProps,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  ariaProps: object;
}) => (
  <div
    className="flex items-center space-x-2 bg-gray-200 dark:bg-gray-700 p-1 rounded-lg"
    {...ariaProps}
  >
    {options.map((opt) => (
      <button
        key={opt.value}
        onClick={() => onChange(opt.value)}
        className={`flex-1 flex items-center justify-center space-x-2 px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
          value === opt.value
            ? 'bg-white dark:bg-gray-800 text-accent-800 dark:text-accent-200 shadow-sm'
            : 'text-gray-700 dark:text-gray-300 hover:bg-white/60 dark:hover:bg-gray-900/20'
        }`}
        aria-pressed={value === opt.value}
      >
        <span>{opt.label}</span>
      </button>
    ))}
  </div>
);

const NumberInput = ({
  value,
  onChange,
  ariaProps,
}: {
  value: number;
  onChange: (v: number) => void;
  ariaProps: object;
}) => (
  <input
    type="number"
    value={value}
    onChange={(e) => {
      if (e.currentTarget.validity.valid && e.currentTarget.value)
        onChange(e.currentTarget.valueAsNumber);
    }}
    min={1}
    max={100}
    className="w-20 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md p-2 text-sm focus:ring-accent-500 focus:border-accent-500"
    {...ariaProps}
  />
);

const LanguageSelector: React.FC<{ ariaProps: object }> = ({ ariaProps }) => {
  const [preference, setPreference] = useAtom(languagePreferenceAtom);
  const detectedLanguage = useAtomValue(browserLanguageAtom);
  const { addToast } = useToast();
  const { t } = useLanguage();

  const handleChange = (newLang: LanguagePreference) => {
    setPreference(newLang);
    addToast(t('settings:languageUpdated'), 'success', 2000);
  };

  const detectedLabel =
    detectedLanguage === 'de' ? t('settings:ui.languages.de') : t('settings:ui.languages.en');

  return (
    <select
      value={preference}
      onChange={(e) => handleChange(e.target.value as LanguagePreference)}
      className="bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md py-2 px-3 text-sm focus:ring-accent-500 focus:border-accent-500"
      {...ariaProps}
    >
      <option value="system">{t('settings:ui.languageSystem', { language: detectedLabel })}</option>
      <option value="de">{t('settings:ui.languages.de')}</option>
      <option value="en">{t('settings:ui.languages.en')}</option>
    </select>
  );
};

const ColorPicker = ({
  value,
  onChange,
  ariaProps,
}: {
  value: string;
  onChange: (v: string) => void;
  ariaProps: object;
}) => (
  <input
    type="color"
    value={value}
    onChange={(e) => onChange(e.target.value)}
    className="w-10 h-10 p-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md cursor-pointer"
    {...ariaProps}
  />
);

const ACCENT_NAMES: readonly AccentColor[] = ['petrol', 'cyan', 'emerald', 'rose', 'violet'];

const AccentColorSelector: React.FC<{
  value: AccentColor;
  onChange: (v: AccentColor) => void;
  ariaProps: object;
}> = ({ value, onChange, ariaProps }) => {
  const { t } = useLanguage();
  return (
    <div className="flex flex-wrap gap-2" {...ariaProps}>
      {ACCENT_NAMES.map((name) => (
        <button
          key={name}
          type="button"
          onClick={() => onChange(name)}
          className={`h-11 w-11 rounded-md ${value === name ? 'ring-[3px] ring-ink ring-offset-2 ring-offset-raised' : ''}`}
          style={{ backgroundColor: ACCENT_COLORS[name][5] }}
          aria-label={t(`settings:ui.accents.${name}`)}
          aria-pressed={value === name}
        />
      ))}
    </div>
  );
};

// --- Settings Panels ---

const UISettingsPanel: React.FC = () => {
  const { t } = useLanguage();
  return (
    <div className="space-y-2">
      <SettingRow
        settingKey="layoutDensity"
        label={t('settings:ui.layoutDensity')}
        description={t('settings:ui.layoutDensityDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <RadioGroup
            value={value}
            onChange={onChange}
            options={[
              { value: 'comfortable', label: t('settings:ui.densities.comfortable') },
              { value: 'compact', label: t('settings:ui.densities.compact') },
            ]}
            ariaProps={ariaProps}
          />
        )}
      />
      <SettingRow
        settingKey="accentColor"
        label={t('settings:ui.accentColor')}
        description={t('settings:ui.accentColorDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <AccentColorSelector value={value} onChange={onChange} ariaProps={ariaProps} />
        )}
      />
      <SettingRow
        settingKey="scrollbarColor"
        label={t('settings:ui.scrollbarColor')}
        description={t('settings:ui.scrollbarColorDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <ColorPicker value={value} onChange={onChange} ariaProps={ariaProps} />
        )}
      />
      <div className="flex flex-col lg:flex-row gap-3 justify-between lg:items-start py-4 border-b border-line">
        <div className="mb-2 sm:mb-0 max-w-md">
          <h4 id="theme-label" className="font-semibold text-ink">
            {t('settings:ui.theme')}
          </h4>
          <p className="text-sm text-soft">{t('settings:ui.themeDesc')}</p>
        </div>
        <ThemeSelector ariaProps={{ 'aria-labelledby': 'theme-label' }} />
      </div>
      <div className="flex flex-col sm:flex-row justify-between sm:items-center py-4">
        <div className="mb-2 sm:mb-0 max-w-md">
          <h4 id="lang-label" className="font-semibold text-ink">
            {t('settings:ui.language')}
          </h4>
          <p className="text-sm text-soft">{t('settings:ui.languageDesc')}</p>
        </div>
        <LanguageSelector ariaProps={{ 'aria-labelledby': 'lang-label' }} />
      </div>
    </div>
  );
};

const AccessibilitySettingsPanel: React.FC = () => {
  const { t } = useLanguage();
  return (
    <div className="space-y-2">
      <SettingRow
        settingKey="fontSize"
        label={t('settings:accessibility.fontSize')}
        description={t('settings:accessibility.fontSizeDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <RadioGroup
            value={value}
            onChange={onChange}
            options={[
              { value: 'sm', label: t('settings:accessibility.sizes.sm') },
              { value: 'base', label: t('settings:accessibility.sizes.base') },
              { value: 'lg', label: t('settings:accessibility.sizes.lg') },
            ]}
            ariaProps={ariaProps}
          />
        )}
      />
      <SettingRow
        settingKey="highContrastMode"
        label={t('settings:accessibility.highContrast')}
        description={t('settings:accessibility.highContrastDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <Toggle value={value} onChange={onChange} ariaProps={ariaProps} />
        )}
      />
      <SettingRow
        settingKey="underlineLinks"
        label={t('settings:accessibility.underlineLinks')}
        description={t('settings:accessibility.underlineLinksDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <Toggle value={value} onChange={onChange} ariaProps={ariaProps} />
        )}
      />
      <SettingRow
        settingKey="disableAnimations"
        label={t('settings:accessibility.disableAnimations')}
        description={t('settings:accessibility.disableAnimationsDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <Toggle value={value} onChange={onChange} ariaProps={ariaProps} />
        )}
      />
    </div>
  );
};

const SearchSettingsPanel: React.FC = () => {
  const { t } = useLanguage();
  return (
    <div className="space-y-2">
      <SettingRow
        settingKey="resultsPerPage"
        label={t('settings:search.resultsPerPage')}
        description={t('settings:search.resultsPerPageDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <NumberInput value={value} onChange={onChange} ariaProps={ariaProps} />
        )}
      />
      <SettingRow
        settingKey="searchSort"
        label={t('settings:search.searchSort')}
        description={t('settings:search.searchSortDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <Select
            value={value}
            onChange={onChange}
            options={SORT_OPTIONS.map((sort) => ({
              value: sort,
              label: t(`searchPopover:sorts.${sort}`),
            }))}
            ariaProps={ariaProps}
          />
        )}
      />
      <SettingRow
        settingKey="showExplorerHub"
        label={t('settings:search.showExplorerHub')}
        description={t('settings:search.showExplorerHubDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <Toggle value={value} onChange={onChange} ariaProps={ariaProps} />
        )}
      />
      <SettingRow
        settingKey="rememberFilters"
        label={t('settings:search.rememberFilters')}
        description={t('settings:search.rememberFiltersDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <Toggle value={value} onChange={onChange} ariaProps={ariaProps} />
        )}
      />
      <SettingRow
        settingKey="rememberSort"
        label={t('settings:search.rememberSort')}
        description={t('settings:search.rememberSortDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <Toggle value={value} onChange={onChange} ariaProps={ariaProps} />
        )}
      />
    </div>
  );
};

const ContentSettingsPanel: React.FC = () => {
  const { t } = useLanguage();
  const viewOptions: { value: View; label: string }[] = [
    { value: 'explore', label: t('sideMenu:explore') },
    { value: 'library', label: t('sideMenu:library') },
    { value: 'books', label: t('sideMenu:books') },
    { value: 'scriptorium', label: t('sideMenu:scriptorium') },
    { value: 'movies', label: t('sideMenu:videothek') },
    { value: 'audio', label: t('sideMenu:audiothek') },
    { value: 'image', label: t('sideMenu:imagesHub') },
    { value: 'recroom', label: t('sideMenu:recRoom') },
    { value: 'aiArchive', label: t('sideMenu:aiArchive') },
  ];
  return (
    <div className="space-y-2">
      <SettingRow
        settingKey="defaultView"
        label={t('settings:content.defaultView')}
        description={t('settings:content.defaultViewDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <Select value={value} onChange={onChange} options={viewOptions} ariaProps={ariaProps} />
        )}
      />
      <SettingRow
        settingKey="defaultDetailTabAll"
        label={t('settings:content.defaultDetailTabAll')}
        description={t('settings:content.defaultDetailTabAllDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <Select
            value={value}
            onChange={onChange}
            options={[
              { value: 'description', label: t('common:description') },
              { value: 'files', label: t('common:files') },
              { value: 'related', label: t('common:related') },
            ]}
            ariaProps={ariaProps}
          />
        )}
      />
      <SettingRow
        settingKey="defaultUploaderDetailTab"
        label={t('settings:content.defaultUploaderDetailTab')}
        description={t('settings:content.defaultUploaderDetailTabDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <Select
            value={value}
            onChange={onChange}
            options={[
              { value: 'uploads', label: t('uploaderDetail:tabs.uploads') },
              { value: 'collections', label: t('uploaderDetail:tabs.collections') },
              { value: 'favorites', label: t('uploaderDetail:tabs.favorites') },
            ]}
            ariaProps={ariaProps}
          />
        )}
      />
      <SettingRow
        settingKey="autoplayMedia"
        label={t('settings:content.autoplayMedia')}
        description={t('settings:content.autoplayMediaDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <Toggle value={value} onChange={onChange} ariaProps={ariaProps} />
        )}
      />
      <SettingRow
        settingKey="openLinksInSameTab"
        label={t('settings:content.openLinksInSameTab')}
        description={t('settings:content.openLinksInSameTabDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <Toggle value={value} onChange={onChange} ariaProps={ariaProps} />
        )}
      />
    </div>
  );
};

const AISettingsPanel: React.FC = () => {
  const { t } = useLanguage();
  const settings = useAtomValue(settingsAtom);
  const choose = useSetAtom(setSettingAtom);
  const provider = settings.aiProvider === undefined ? 'gemini' : String(settings.aiProvider);
  return (
    <div className="space-y-3">
      <label className="block font-bold" htmlFor="ai-provider">
        {t('settings:provider.label')}
      </label>
      <select
        id="ai-provider"
        className={FIELD}
        value={provider}
        onChange={(event) => choose({ key: 'aiProvider', value: event.target.value })}
      >
        <option value="gemini">Google Gemini</option>
        <option value="openrouter">OpenRouter</option>
        {!['openrouter', 'gemini'].includes(provider) && (
          <option value={provider} disabled>
            {t('settings:provider.unsupported')}
          </option>
        )}
      </select>
      {provider === 'openrouter' && <OpenRouterSettings />}
      {provider === 'gemini' && (
        <>
          <div className="py-4 border-b border-line">
            <h3 className="text-sm font-semibold text-ink">{t('settings:apiKey.title')}</h3>
            <p className="mt-1 mb-3 text-sm text-soft">{t('settings:apiKey.description')}</p>
            <ApiKeyInput />
          </div>

          <SettingRow
            settingKey="geminiModel"
            label={t('settings:ai.geminiModel')}
            description={t('settings:ai.geminiModelDesc')}
            renderControl={(value, onChange, ariaProps) => (
              <GeminiModelSelector value={value} onChange={onChange} ariaProps={ariaProps} />
            )}
          />

          <div className="pt-4 border-t border-line">
            <details className="rounded-lg border border-line bg-page p-3">
              <summary className="cursor-pointer text-sm font-semibold text-ink">
                {t('settings:provider.google')}
              </summary>
              <p className="mt-2 text-sm text-soft">{t('settings:provider.googleHint')}</p>
              <div className="mt-3">
                <GoogleLoginButton />
              </div>
            </details>
          </div>
        </>
      )}
      <SettingRow
        settingKey="enableAiFeatures"
        label={t('settings:ai.enableAiFeatures')}
        description={t('settings:ai.enableAiFeaturesDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <Toggle value={value} onChange={onChange} ariaProps={ariaProps} />
        )}
      />
      <SettingRow
        settingKey="autoArchiveAI"
        label={t('settings:ai.autoArchiveAI')}
        description={t('settings:ai.autoArchiveAIDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <Toggle value={value} onChange={onChange} ariaProps={ariaProps} />
        )}
      />
      <SettingRow
        settingKey="defaultAiTab"
        label={t('settings:ai.defaultAiTab')}
        description={t('settings:ai.defaultAiTabDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <Select
            value={value}
            onChange={onChange}
            options={[
              { value: 'description', label: t('common:description') },
              { value: 'ai', label: t('common:aiAnalysis') },
            ]}
            ariaProps={ariaProps}
          />
        )}
      />
      <SettingRow
        settingKey="autoRunEntityExtraction"
        label={t('settings:ai.autoRunEntityExtraction')}
        description={t('settings:ai.autoRunEntityExtractionDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <Toggle value={value} onChange={onChange} ariaProps={ariaProps} />
        )}
      />
      <SettingRow
        settingKey="summaryTone"
        label={t('settings:ai.summaryTone')}
        description={t('settings:ai.summaryToneDesc')}
        renderControl={(value, onChange, ariaProps) => (
          <Select
            value={value}
            onChange={onChange}
            options={[
              { value: 'simple', label: t('settings:ai.tones.simple') },
              { value: 'detailed', label: t('settings:ai.tones.detailed') },
              { value: 'academic', label: t('settings:ai.tones.academic') },
            ]}
            ariaProps={ariaProps}
          />
        )}
      />
    </div>
  );
};

const DataSettingsPanel: React.FC<{ showConfirmation: (options: ConfirmationOptions) => void }> = ({
  showConfirmation,
}) => {
  const { t } = useLanguage();
  const { addToast } = useToast();
  const resetSettings = useSetAtom(resetSettingsAtom);
  const clearSearchHistory = useSetAtom(clearSearchHistoryAtom);
  const clearLibrary = useSetAtom(clearLibraryAtom);
  const clearScriptorium = useSetAtom(clearScriptoriumAtom);
  const clearAIArchive = useSetAtom(clearAIArchiveAtom);

  const handleResetApp = () => {
    showConfirmation({
      title: t('settings:data.resetAppTitle'),
      message: t('settings:data.resetAppConfirm'),
      confirmLabel: t('settings:data.resetAppButton'),
      confirmClass: 'bg-orange-600 hover:bg-orange-700 focus:ring-orange-500',
      onConfirm: async () => {
        try {
          await resetAppOfflineCache();
        } catch (err) {
          logger.error('[ResetApp]', err);
        } finally {
          reloadPage();
        }
      },
    });
  };

  const handleExport = () => {
    try {
      const data = exportAllData();
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `archive-explorer-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      addToast(t('settings:data.exportSuccess'), 'success');
    } catch (error) {
      logger.error(error);
      addToast(t('settings:data.exportError'), 'error');
    }
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const jsonString = e.target?.result as string;
        showConfirmation({
          title: t('settings:data.importButtonConfirm'),
          message: t('settings:data.importConfirm'),
          confirmLabel: t('settings:data.importButtonConfirm'),
          onConfirm: () => {
            try {
              importData(jsonString);
              addToast(t('settings:data.importSuccess'), 'success');
              setTimeout(reloadPage, 1500);
            } catch (importError) {
              addToast(
                importError instanceof Error ? importError.message : t('settings:data.importError'),
                'error',
              );
            }
          },
        });
      } catch {
        addToast(t('settings:data.importErrorFile'), 'error');
      } finally {
        if (event.target) event.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const createDataResetHandler =
    (name: string, descriptionKey: string, clearAtom: () => void) => () => {
      showConfirmation({
        title: t('settings:data.clearDataTitle', { name }),
        message: t(descriptionKey),
        confirmLabel: t('common:delete'),
        confirmClass: 'bg-red-600 hover:bg-red-700 focus:ring-red-500',
        onConfirm: () => {
          clearAtom();
          addToast(t('settings:data.clearDataSuccess', { name }), 'success');
        },
      });
    };

  const dataClearingActions = [
    {
      name: t('sideMenu:library'),
      descriptionKey: 'settings:data.clearLibraryDesc',
      handler: createDataResetHandler(
        t('sideMenu:library'),
        'settings:data.clearLibraryDesc',
        clearLibrary,
      ),
    },
    {
      name: t('sideMenu:scriptorium'),
      descriptionKey: 'settings:data.clearScriptoriumDesc',
      handler: createDataResetHandler(
        t('sideMenu:scriptorium'),
        'settings:data.clearScriptoriumDesc',
        () => {
          invalidateAiSession();
          clearScriptorium();
        },
      ),
    },
    {
      name: t('sideMenu:aiArchive'),
      descriptionKey: 'settings:data.clearAIArchiveDesc',
      handler: createDataResetHandler(
        t('sideMenu:aiArchive'),
        'settings:data.clearAIArchiveDesc',
        () => {
          invalidateAiSession();
          clearAIArchive();
        },
      ),
    },
    {
      name: t('settings:data.searchHistory'),
      descriptionKey: 'settings:data.clearHistoryDesc',
      handler: createDataResetHandler(
        t('settings:data.searchHistory'),
        'settings:data.clearHistoryDesc',
        clearSearchHistory,
      ),
    },
    {
      name: t('settings:data.resetAll'),
      descriptionKey: 'settings:data.resetAllDesc',
      handler: createDataResetHandler(
        t('settings:data.resetAll'),
        'settings:data.resetAllDesc',
        () => {
          disconnectOpenRouter();
          discardOpenRouterAttempt();
          resetSettings();
        },
      ),
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white pt-2">
          {t('settings:data.backupAndRestore')}
        </h3>
        <div className="py-4 border-b border-line">
          <h4 className="font-semibold text-ink mb-2">{t('settings:data.exportAll')}</h4>
          <p className="text-sm text-soft mb-4">{t('settings:data.exportAllDesc')}</p>
          <button
            onClick={handleExport}
            className="flex items-center space-x-2 px-4 py-2 text-sm font-semibold bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
          >
            <DownloadIcon />
            <span>{t('settings:data.exportButton')}</span>
          </button>
        </div>
        <div className="py-4">
          <h4 className="font-semibold text-ink mb-2">{t('settings:data.importAll')}</h4>
          <p className="text-sm text-soft mb-4">{t('settings:data.importAllDesc')}</p>
          <label className="flex items-center space-x-2 px-4 py-2 text-sm font-semibold bg-accent-600 text-white rounded-md hover:bg-accent-700 transition-colors cursor-pointer">
            <UploadIcon />
            <span>{t('settings:data.importButton')}</span>
            <input type="file" accept=".json" className="hidden" onChange={handleImport} />
          </label>
        </div>
      </div>

      <CacheManager />

      <PWAInstallManager />

      <div className="p-4 bg-orange-500/10 border border-orange-500/30 rounded-lg">
        <h3 className="text-base font-semibold text-orange-400">
          {t('settings:data.resetAppTitle')}
        </h3>
        <p className="text-sm text-orange-300/80 mt-1 mb-3">{t('settings:data.resetAppDesc')}</p>
        <button
          onClick={handleResetApp}
          className="flex items-center space-x-2 px-4 py-2 text-sm font-semibold bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500"
        >
          <span>{t('settings:data.resetAppButton')}</span>
        </button>
      </div>

      <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
        <h3 className="text-lg font-semibold text-red-400">{t('settings:data.dangerZone')}</h3>
        <p className="text-sm text-red-300/80 mb-4">{t('settings:data.dangerZoneDesc')}</p>
        <div className="space-y-4">
          {dataClearingActions.map((action) => (
            <div
              key={action.name}
              className="flex flex-col sm:flex-row items-start sm:items-center justify-between"
            >
              <div>
                <h4 className="font-semibold text-ink">{action.name}</h4>
                <p className="text-sm text-soft max-w-md">{t(action.descriptionKey)}</p>
              </div>
              <button
                onClick={action.handler}
                className="mt-2 sm:mt-0 flex-shrink-0 px-3 py-1.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors"
              >
                {t('common:delete')}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const getSections = (t: (key: string) => string) => [
  { id: 'ui', label: t('settings:sections.ui'), icon: <ImageIcon className="w-5 h-5" /> },
  {
    id: 'accessibility',
    label: t('settings:sections.accessibility'),
    icon: <EyeIcon className="w-5 h-5" />,
  },
  { id: 'search', label: t('settings:sections.search'), icon: <SearchIcon className="w-5 h-5" /> },
  { id: 'content', label: t('settings:sections.content'), icon: <BookIcon className="w-5 h-5" /> },
  { id: 'ai', label: t('settings:sections.ai'), icon: <SparklesIcon className="w-5 h-5" /> },
  { id: 'data', label: t('settings:sections.data'), icon: <TrashIcon className="w-5 h-5" /> },
];

// --- Main View ---

interface SettingsViewProps {
  showConfirmation: (options: ConfirmationOptions) => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ showConfirmation }) => {
  const { t } = useLanguage();
  const [activeSection, setActiveSection] = useState<SettingsSectionId>('ui');
  const [focusSection, setFocusSection] = useAtom(settingsFocusSectionAtom);
  const sections = getSections(t);

  useEffect(() => {
    if (focusSection) {
      setActiveSection(focusSection);
      setFocusSection(null);
    }
  }, [focusSection, setFocusSection]);

  const renderSectionContent = () => {
    switch (activeSection) {
      case 'ui':
        return <UISettingsPanel />;
      case 'accessibility':
        return <AccessibilitySettingsPanel />;
      case 'search':
        return <SearchSettingsPanel />;
      case 'content':
        return <ContentSettingsPanel />;
      case 'ai':
        return <AISettingsPanel />;
      case 'data':
        return <DataSettingsPanel showConfirmation={showConfirmation} />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-8 animate-page-fade-in">
      <header className="text-center">
        <h1 className="font-title text-3xl font-bold text-ink">{t('settings:title')}</h1>
        <p className="mt-2 text-lg text-soft">{t('settings:subtitle')}</p>
      </header>
      <div className="flex flex-col md:flex-row gap-8">
        <aside className="md:w-1/4">
          <nav className="grid gap-1 sm:grid-cols-2 md:grid-cols-1">
            {sections.map((section) => (
              <button
                key={section.id}
                aria-current={activeSection === section.id ? 'page' : undefined}
                onClick={() => setActiveSection(section.id as SettingsSectionId)}
                className="w-full flex items-center space-x-3 p-3 rounded-lg text-left text-ink hover:bg-raised aria-[current=page]:bg-label aria-[current=page]:text-label-ink aria-[current=page]:border-b-4 aria-[current=page]:border-stripe"
              >
                {section.icon}
                <span className="font-medium">{section.label}</span>
              </button>
            ))}
          </nav>
        </aside>
        <main className="min-w-0 flex-1 p-4 sm:p-6 bg-raised rounded-lg border border-line">
          {renderSectionContent()}
        </main>
      </div>
    </div>
  );
};

export default SettingsView;
