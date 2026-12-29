import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { ApiKeyInput } from '@/components/ApiKeyInput';
import { GoogleLoginButton } from '@/components/GoogleLoginButton';
import { ChoiceField } from '@/components/ui/ChoiceField';
import { useLanguage } from '@/hooks/useLanguage';
import { setSettingAtom, settingsAtom } from '@/store/settings';
import { OptionsSetting, SwitchSetting, useSetting } from './controls';
import { GeminiModelSelector } from './GeminiModelSelector';
import { OpenRouterSettings } from './OpenRouterSettings';
import { SettingRow } from './SettingRow';

const PROVIDERS: readonly { id: string; name: string }[] = [
  { id: 'gemini', name: 'Google Gemini' },
  { id: 'openrouter', name: 'OpenRouter' },
];

const ProviderSetting: React.FC<{ provider: string }> = ({ provider }) => {
  const { t } = useLanguage();
  const store = useSetAtom(setSettingAtom);
  const isKnown = PROVIDERS.some(({ id }) => id === provider);
  const options = [
    ...PROVIDERS.map(({ id, name }) => ({ value: id, label: name })),
    // From a backup or a later version. It stays visible until somebody picks another one.
    ...(isKnown
      ? []
      : [{ value: provider, label: t('settings:provider.unsupported'), disabled: true }]),
  ];
  return (
    <SettingRow id="provider">
      {(labels) => (
        <ChoiceField
          id="ai-provider"
          value={provider}
          options={options}
          onPick={(value) => store({ key: 'aiProvider', value })}
          {...labels}
        />
      )}
    </SettingRow>
  );
};

const GeminiSettings: React.FC = () => {
  const [model, setModel] = useSetting('geminiModel');
  return (
    <>
      <SettingRow id="geminiKey">{() => <ApiKeyInput />}</SettingRow>
      <SettingRow id="geminiModel">
        {(labels) => <GeminiModelSelector value={model} onChange={setModel} ariaProps={labels} />}
      </SettingRow>
      <SettingRow id="googleSignIn">{() => <GoogleLoginButton />}</SettingRow>
    </>
  );
};

export const AiSettings: React.FC = () => {
  const { t } = useLanguage();
  const { aiProvider } = useAtomValue(settingsAtom);
  const provider = aiProvider === undefined ? 'gemini' : String(aiProvider);
  return (
    <>
      <SwitchSetting id="enableAiFeatures" />
      <ProviderSetting provider={provider} />
      {provider === 'gemini' && <GeminiSettings />}
      {provider === 'openrouter' && (
        <SettingRow id="openRouter">{() => <OpenRouterSettings />}</SettingRow>
      )}
      <SwitchSetting id="autoArchiveAI" />
      <OptionsSetting
        id="defaultAiTab"
        options={[
          { value: 'description', label: t('common:description') },
          { value: 'ai', label: t('common:aiAnalysis') },
        ]}
      />
      <SwitchSetting id="autoRunEntityExtraction" />
      <OptionsSetting
        id="summaryTone"
        options={(['simple', 'detailed', 'academic'] as const).map((value) => ({
          value,
          label: t(`settings:ai.tones.${value}`),
        }))}
      />
    </>
  );
};
