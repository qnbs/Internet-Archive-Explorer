import type React from 'react';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import type { ConfirmationOptions } from '@/types';
import { reloadPage } from '@/utils/leavePage';
import { logger } from '@/utils/logger';
import { resetAppOfflineCache } from '@/utils/pwaReset';
import { BackupSettings } from './BackupSettings';
import { CacheManager } from './CacheManager';
import { DeleteSettings, ResetSettings } from './DeleteSettings';
import { PWAInstallManager } from './PWAInstallManager';
import { SettingRow } from './SettingRow';

interface DataSettingsProps {
  showConfirmation: (options: ConfirmationOptions) => void;
}

/** Helps if the app is stuck on an old version. All data stays. */
const RepairSetting: React.FC<DataSettingsProps> = ({ showConfirmation }) => {
  const { t } = useLanguage();
  const ask = () =>
    showConfirmation({
      title: t('settings:data.repair'),
      message: t('settings:data.repairConfirm'),
      confirmLabel: t('settings:data.repairButton'),
      onConfirm: async () => {
        try {
          await resetAppOfflineCache();
        } catch (error) {
          logger.error('[ResetApp]', error);
        } finally {
          reloadPage();
        }
      },
    });
  return (
    <SettingRow id="repair">
      {() => (
        <button type="button" onClick={ask} className={SECONDARY_ACTION}>
          {t('settings:data.repairButton')}
        </button>
      )}
    </SettingRow>
  );
};

const Group: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="pt-4 first:pt-0">
    <h3 className="border-b-2 border-edge pb-2 pt-4 text-lg font-bold text-ink">{title}</h3>
    {children}
  </section>
);

export const DataSettings: React.FC<DataSettingsProps> = ({ showConfirmation }) => {
  const { t } = useLanguage();
  return (
    <>
      <Group title={t('settings:data.groups.backup')}>
        <BackupSettings showConfirmation={showConfirmation} />
      </Group>
      <Group title={t('settings:data.groups.app')}>
        <PWAInstallManager />
        <CacheManager />
        <RepairSetting showConfirmation={showConfirmation} />
        <ResetSettings showConfirmation={showConfirmation} />
      </Group>
      <Group title={t('settings:data.groups.delete')}>
        <DeleteSettings showConfirmation={showConfirmation} />
      </Group>
    </>
  );
};
