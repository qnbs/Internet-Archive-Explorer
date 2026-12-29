import { Download, Upload } from 'lucide-react';
import type React from 'react';
import { useRef } from 'react';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import { exportAllData, importData } from '@/services/dataService';
import type { ConfirmationOptions } from '@/types';
import { reloadPage } from '@/utils/leavePage';
import { logger } from '@/utils/logger';
import { SettingRow } from './SettingRow';

const RELOAD_AFTER_MS = 1500;

const saveFile = (text: string, name: string) => {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

interface BackupSettingsProps {
  showConfirmation: (options: ConfirmationOptions) => void;
}

/** Saves everything as a file and brings it back. */
export const BackupSettings: React.FC<BackupSettingsProps> = ({ showConfirmation }) => {
  const { t } = useLanguage();
  const { addToast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const save = () => {
    try {
      const day = new Date().toISOString().split('T')[0];
      saveFile(exportAllData(), `archive-explorer-backup-${day}.json`);
      addToast(t('settings:data.exportSuccess'), 'success');
    } catch (error) {
      logger.error(error);
      addToast(t('settings:data.exportError'), 'error');
    }
  };

  const restore = (text: string) => {
    try {
      importData(text);
    } catch (error) {
      logger.warn('The backup was refused.', error);
      addToast(t('settings:data.importError'), 'error');
      return;
    }
    addToast(t('settings:data.importSuccess'), 'success');
    setTimeout(reloadPage, RELOAD_AFTER_MS);
  };

  const askToRestore = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      showConfirmation({
        title: t('settings:data.importTitle'),
        message: t('settings:data.importConfirm'),
        confirmLabel: t('settings:data.importButtonConfirm'),
        onConfirm: () => restore(text),
      });
    } catch (error) {
      logger.warn('The file could not be read.', error);
      addToast(t('settings:data.importErrorFile'), 'error');
    } finally {
      // Otherwise the same file could not be chosen again.
      input.value = '';
    }
  };

  return (
    <>
      <SettingRow id="exportAll">
        {() => (
          <button type="button" onClick={save} className={SECONDARY_ACTION}>
            <Download className="h-5 w-5" aria-hidden />
            {t('settings:data.exportButton')}
          </button>
        )}
      </SettingRow>
      <SettingRow id="importAll">
        {() => (
          <>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className={SECONDARY_ACTION}
            >
              <Upload className="h-5 w-5" aria-hidden />
              {t('settings:data.importButton')}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              hidden
              aria-label={t('settings:data.importButton')}
              onChange={(event) => void askToRestore(event)}
            />
          </>
        )}
      </SettingRow>
    </>
  );
};
