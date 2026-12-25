import { useAtomValue, useSetAtom } from 'jotai';
import { Settings } from 'lucide-react';
import React from 'react';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { useNavigation } from '@/hooks/useNavigation';
import { hasGeminiApiKeyAtom } from '@/store/geminiApiKey';
import { settingsFocusSectionAtom } from '@/store/settingsNavigation';

interface GeminiKeyPromptProps {
  /** When true, always render the prompt (e.g. before an action). Default: show only when no key. */
  forceShow?: boolean;
  className?: string;
  /** Called when the user leaves for the settings, e.g. to close the surrounding dialog. */
  onNavigate?: () => void;
}

export const GeminiKeyPrompt: React.FC<GeminiKeyPromptProps> = ({
  forceShow = false,
  className = '',
  onNavigate,
}) => {
  const { t } = useLanguage();
  const { navigateTo } = useNavigation();
  const hasKey = useAtomValue(hasGeminiApiKeyAtom);
  const setFocusSection = useSetAtom(settingsFocusSectionAtom);

  if (hasKey && !forceShow) return null;

  return (
    <div className={`flex flex-col items-start gap-3 ${className}`} role="status">
      <p className="max-w-[60ch]">{t('common:geminiKeyPrompt.text')}</p>
      <button
        type="button"
        onClick={() => {
          setFocusSection('ai');
          onNavigate?.();
          navigateTo('settings');
        }}
        className={SECONDARY_ACTION}
      >
        <Settings className="h-5 w-5" aria-hidden />
        {t('common:geminiKeyPrompt.openSettings')}
      </button>
    </div>
  );
};
