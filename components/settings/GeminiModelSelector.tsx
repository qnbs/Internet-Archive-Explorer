import type React from 'react';
import { useId, useRef, useState } from 'react';
import { FIELD, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import {
  GEMINI_MODEL_PRESETS,
  isValidGeminiModelId,
  normalizeGeminiModelId,
  resolveGeminiModel,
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
      <div className="flex w-full flex-col gap-2 sm:flex-row">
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
          className={`${FIELD} min-w-0`}
        />
        <button type="button" onClick={handleApply} className={SECONDARY_ACTION}>
          {t('settings:ai.customModelSave')}
        </button>
      </div>
      {isInvalid && (
        <p id={errorId} role="alert" className="text-sm font-semibold text-ink">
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
  const effectiveModel = resolveGeminiModel(value);
  const isPreset = PRESET_IDS.has(effectiveModel);
  const [useCustom, setUseCustom] = useState(!isPreset);
  const selectRef = useRef<HTMLSelectElement>(null);

  const applyModel = (modelId: string) => {
    const isKnownPreset = PRESET_IDS.has(modelId);
    setUseCustom(!isKnownPreset);
    // The custom field disappears with its focused button, so hand the focus over.
    if (isKnownPreset) selectRef.current?.focus();
    onChange(modelId);
  };

  const handleSelectChange = (next: string) => {
    if (next === CUSTOM_OPTION) setUseCustom(true);
    else applyModel(next);
  };

  return (
    <div className="flex flex-col gap-2">
      <select
        ref={selectRef}
        id="gemini-model-select"
        value={useCustom ? CUSTOM_OPTION : effectiveModel}
        onChange={(e) => handleSelectChange(e.target.value)}
        className={FIELD}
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
