import { useAtom } from 'jotai';
import { ClipboardPaste, ExternalLink, Eye, EyeOff } from 'lucide-react';
import React, { useCallback, useState } from 'react';
import { FIELD, FIELD_LABEL, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { isPlausibleGeminiApiKey } from '@/services/geminiApiKeyStorage';
import { geminiApiKeyAtom } from '@/store/geminiApiKey';

const AI_STUDIO_KEY_URL = 'https://aistudio.google.com/app/apikey';

export const ApiKeyInput: React.FC = () => {
  const { t } = useLanguage();
  const [apiKey, setApiKeyAtom] = useAtom(geminiApiKeyAtom);
  const [draft, setDraft] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [isSaved, setIsSaved] = useState(() => Boolean(apiKey.trim()));
  const [validationHint, setValidationHint] = useState<string | null>(null);
  const inputId = 'gemini-api-key-input';
  const hintId = `${inputId}-hint`;

  const handleSave = useCallback(() => {
    const value = draft.trim();
    if (!isPlausibleGeminiApiKey(value)) {
      setValidationHint(t('settings:apiKey.invalidFormat'));
      setIsSaved(false);
      return;
    }
    setValidationHint(null);
    setApiKeyAtom(value);
    setDraft('');
    setShowKey(false);
    setIsSaved(Boolean(value));
  }, [draft, setApiKeyAtom, t]);

  const handleClear = useCallback(() => {
    if (!window.confirm(t('settings:apiKey.clearConfirm'))) return;
    setDraft('');
    setApiKeyAtom('');
    setIsSaved(false);
    setValidationHint(null);
  }, [setApiKeyAtom, t]);

  const handlePaste = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setDraft(text.trim());
    } catch {
      setValidationHint(t('settings:apiKey.pasteFailed'));
    }
  }, [t]);

  const statusText = t(isSaved ? 'settings:apiKey.saved' : 'settings:apiKey.notSaved');

  return (
    <div className="space-y-3">
      <p className="text-sm text-soft">{t('settings:apiKey.privacy')}</p>
      <div>
        <label htmlFor={inputId} className={FIELD_LABEL}>
          {t('settings:apiKey.label')}
        </label>
        <div className="flex flex-wrap gap-2">
          <div className="relative w-full">
            <input
              id="gemini-api-key-input"
              type={showKey ? 'text' : 'password'}
              autoComplete="off"
              spellCheck={false}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setIsSaved(false);
                setValidationHint(null);
              }}
              placeholder={t('settings:apiKey.placeholder')}
              aria-describedby={hintId}
              className={`${FIELD} !pr-24`}
            />
            <div className="absolute inset-y-0 right-1 flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="inline-flex h-11 w-11 items-center justify-center text-link hover:bg-page"
                aria-label={showKey ? t('settings:apiKey.hideKey') : t('settings:apiKey.showKey')}
              >
                {showKey ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
              </button>
              <button
                type="button"
                onClick={() => void handlePaste()}
                className="inline-flex h-11 w-11 items-center justify-center text-link hover:bg-page"
                aria-label={t('settings:apiKey.paste')}
              >
                <ClipboardPaste size={16} aria-hidden />
              </button>
            </div>
          </div>
          <button
            type="button"
            disabled={!draft.trim()}
            onClick={handleSave}
            className={SECONDARY_ACTION}
          >
            {t('settings:apiKey.save')}
          </button>
          {apiKey && (
            <button type="button" onClick={handleClear} className={SECONDARY_ACTION}>
              {t('settings:apiKey.clear')}
            </button>
          )}
        </div>
        <p id={hintId} className="mt-2 text-sm text-ink" role="status">
          {validationHint ?? statusText}
        </p>
      </div>
      <a
        href={AI_STUDIO_KEY_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 min-h-11 font-semibold text-link hover:underline"
      >
        {t('settings:apiKey.getKey')}
        <ExternalLink size={14} aria-hidden />
      </a>
      <p className="text-sm text-soft">{t('settings:apiKey.storageNote')}</p>
    </div>
  );
};

export default ApiKeyInput;
