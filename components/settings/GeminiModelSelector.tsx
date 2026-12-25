import type React from 'react';
import { useId, useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import {
  DEFAULT_GEMINI_MODEL,
  GEMINI_MODEL_PRESETS,
  isValidGeminiModelId,
  normalizeGeminiModelId,
} from '@/store/settings';

const CUSTOM_OPTION = '__custom__';
const PRESET_IDS = new Set<string>(GEMINI_MODEL_PRESETS.map((preset) => preset.id));

interface CustomModelFieldProps {
  initialValue: string;
  onApply: (modelId: string) => void;
}

const CustomModelField: React.FC<CustomModelFieldProps> = ({ initialValue, onApply }) => {
  const { t } = useLanguage();
  const errorId = useId();
  const [draft, setDraft] = useState(initialValue);
  const [isInvalid, setIsInvalid] = useState(false);

  const handleApply = () => {
    const modelId = normalizeGeminiModelId(draft);
    if (!isValidGeminiModelId(modelId)) {
      setIsInvalid(true);
      return;
    }
    setDraft(modelId);
    onApply(modelId);
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
        <input
          id="gemini-custom-model-input"
          type="text"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setIsInvalid(false);
          }}
          placeholder={t('settings:ai.customModelPlaceholder')}
          aria-label={t('settings:ai.geminiModels.custom')}
          aria-invalid={isInvalid || undefined}
          aria-describedby={isInvalid ? errorId : undefined}
          className="bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md py-1.5 px-3 text-sm focus:ring-accent-500 focus:border-accent-500"
        />
        <button
          type="button"
          onClick={handleApply}
          className="px-3 py-1.5 text-sm font-semibold bg-accent-600 text-white rounded-md hover:bg-accent-700 transition-colors touch-target-min focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900"
        >
          {t('settings:ai.customModelSave')}
        </button>
      </div>
      {isInvalid && (
        <p id={errorId} role="alert" className="text-xs text-red-600 dark:text-red-400">
          {t('settings:ai.customModelInvalid')}
        </p>
      )}
    </>
  );
};

interface GeminiModelSelectorProps {
  value: string;
  onChange: (value: string) => void;
  ariaProps: { 'aria-labelledby': string; 'aria-describedby': string };
}

export const GeminiModelSelector: React.FC<GeminiModelSelectorProps> = ({
  value,
  onChange,
  ariaProps,
}) => {
  const { t } = useLanguage();
  const effectiveModel = normalizeGeminiModelId(value ?? '') || DEFAULT_GEMINI_MODEL;
  const isPreset = PRESET_IDS.has(effectiveModel);
  const [useCustom, setUseCustom] = useState(!isPreset);

  const applyModel = (modelId: string) => {
    setUseCustom(!PRESET_IDS.has(modelId));
    onChange(modelId);
  };

  const handleSelectChange = (next: string) => {
    if (next === CUSTOM_OPTION) setUseCustom(true);
    else applyModel(next);
  };

  return (
    <div className="flex flex-col items-stretch sm:items-end gap-2">
      <select
        id="gemini-model-select"
        value={useCustom ? CUSTOM_OPTION : effectiveModel}
        onChange={(e) => handleSelectChange(e.target.value)}
        className="bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md py-2 px-3 text-sm focus:ring-accent-500 focus:border-accent-500"
        {...ariaProps}
      >
        {GEMINI_MODEL_PRESETS.map((preset) => (
          <option key={preset.id} value={preset.id}>
            {t(preset.labelKey)} ({preset.id})
          </option>
        ))}
        <option value={CUSTOM_OPTION}>{t('settings:ai.geminiModels.custom')}</option>
      </select>
      {useCustom && (
        <CustomModelField initialValue={isPreset ? '' : effectiveModel} onApply={applyModel} />
      )}
    </div>
  );
};
