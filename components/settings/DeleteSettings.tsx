import { useSetAtom } from 'jotai';
import { RotateCcw, Trash2 } from 'lucide-react';
import type React from 'react';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import { invalidateAiSession } from '@/services/ai/credentials';
import { disconnect as disconnectOpenRouter } from '@/services/ai/openrouter/connection';
import { discardOpenRouterAttempt } from '@/services/ai/openrouter/signIn';
import { clearAIArchiveAtom } from '@/store/aiArchive';
import { clearLibraryAtom } from '@/store/favorites';
import { clearScriptoriumAtom } from '@/store/scriptorium';
import { clearSearchHistoryAtom } from '@/store/search';
import { resetSettingsAtom } from '@/store/settings';
import type { ConfirmationOptions } from '@/types';
import type { SettingId } from '@/utils/settingsIndex';
import { SettingRow } from './SettingRow';

interface DeleteSettingsProps {
  showConfirmation: (options: ConfirmationOptions) => void;
}

/** Back to the defaults. Nothing that the user collected gets lost. */
export const ResetSettings: React.FC<DeleteSettingsProps> = ({ showConfirmation }) => {
  const { t } = useLanguage();
  const { addToast } = useToast();
  const resetSettings = useSetAtom(resetSettingsAtom);
  const ask = () =>
    showConfirmation({
      title: t('settings:data.resetTitle'),
      message: t('settings:data.resetSettingsDesc'),
      confirmLabel: t('settings:data.resetButton'),
      onConfirm: () => {
        disconnectOpenRouter();
        discardOpenRouterAttempt();
        resetSettings();
        addToast(t('settings:data.resetSuccess'), 'success');
      },
    });
  return (
    <SettingRow id="resetSettings">
      {() => (
        <button type="button" onClick={ask} className={SECONDARY_ACTION}>
          <RotateCcw className="h-5 w-5" aria-hidden />
          {t('settings:data.resetButton')}
        </button>
      )}
    </SettingRow>
  );
};

/** Each of these deletes something for good, so each names what it deletes. */
export const DeleteSettings: React.FC<DeleteSettingsProps> = ({ showConfirmation }) => {
  const { t } = useLanguage();
  const { addToast } = useToast();
  const clearLibrary = useSetAtom(clearLibraryAtom);
  const clearScriptorium = useSetAtom(clearScriptoriumAtom);
  const clearAIArchive = useSetAtom(clearAIArchiveAtom);
  const clearSearchHistory = useSetAtom(clearSearchHistoryAtom);

  const things: { id: SettingId; name: string; clear: () => void }[] = [
    { id: 'clearLibrary', name: t('sideMenu:library'), clear: () => clearLibrary() },
    {
      id: 'clearScriptorium',
      name: t('sideMenu:scriptorium'),
      clear: () => {
        invalidateAiSession();
        clearScriptorium();
      },
    },
    {
      id: 'clearAiArchive',
      name: t('sideMenu:aiArchive'),
      clear: () => {
        invalidateAiSession();
        clearAIArchive();
      },
    },
    {
      id: 'clearHistory',
      name: t('settings:data.searchHistory'),
      clear: () => clearSearchHistory(),
    },
  ];

  return things.map(({ id, name, clear }) => (
    <SettingRow key={id} id={id}>
      {(labels) => (
        <button
          type="button"
          onClick={() =>
            showConfirmation({
              title: t('settings:data.clearDataTitle', { name }),
              message: `${t(`settings:data.${id}Desc`)} ${t('settings:data.forGood')}`,
              confirmLabel: t('common:delete'),
              onConfirm: () => {
                clear();
                addToast(t('settings:data.clearDataSuccess', { name }), 'success');
              },
            })
          }
          className={SECONDARY_ACTION}
          aria-describedby={labels['aria-describedby']}
        >
          <Trash2 className="h-5 w-5" aria-hidden />
          {t(`settings:data.${id}`)}
        </button>
      )}
    </SettingRow>
  ));
};
