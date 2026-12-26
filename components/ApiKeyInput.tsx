import { useAtom } from 'jotai';
import { ClipboardPaste, ExternalLink, Eye, EyeOff } from 'lucide-react';
import React, { useCallback, useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import {
  GEMINI_API_KEY_STORAGE_KEY,
  isPlausibleGeminiApiKey,
} from '@/services/geminiApiKeyStorage';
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
        <label htmlFor={inputId} className="block text-sm font-medium text-ink">
          {t('settings:apiKey.label')}
        </label>
        <div className="mt-2 flex flex-col sm:flex-row gap-2">
          <div className="relative flex-grow">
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
              className="w-full min-h-11 bg-field text-ink border-2 border-edge rounded-md py-2 pl-3 pr-24 text-sm focus:ring-board focus:border-board"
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
            className="px-4 py-2 text-sm font-semibold bg-wall text-label rounded-md min-h-11 hover:underline disabled:opacity-60"
          >
            {t('settings:apiKey.save')}
          </button>
          {apiKey && (
            <button
              type="button"
              onClick={handleClear}
              className="px-4 py-2 text-sm font-semibold bg-page border-2 border-edge text-ink rounded-md min-h-11"
            >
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
        className="inline-flex items-center gap-2 text-sm font-medium text-link hover:underline touch-target-min"
      >
        {t('settings:apiKey.getKey')}
        <ExternalLink size={14} aria-hidden />
      </a>
      <p className="text-xs text-soft">
        {t('settings:apiKey.storageNote', { key: GEMINI_API_KEY_STORAGE_KEY })}
      </p>
    </div>
  );
};

export default ApiKeyInput;
