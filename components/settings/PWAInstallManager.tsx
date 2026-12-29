import { useAtomValue, useSetAtom } from 'jotai';
import { Check, Download } from 'lucide-react';
import type React from 'react';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { modalAtom } from '@/store/app';
import { isAppInstalledAtom } from '@/store/pwa';
import { SettingRow } from './SettingRow';

export const PWAInstallManager: React.FC = () => {
  const { t } = useLanguage();
  const setModal = useSetAtom(modalAtom);
  const isInstalled = useAtomValue(isAppInstalledAtom);
  return (
    <SettingRow id="installApp">
      {() =>
        isInstalled ? (
          <p className="flex min-h-11 items-center gap-2 font-semibold text-ink">
            <Check className="h-5 w-5 text-link" aria-hidden />
            {t('settings:data.installedButton')}
          </p>
        ) : (
          // The dialog knows what this browser needs.
          <button
            type="button"
            onClick={() => setModal({ type: 'pwaInstall' })}
            className={SECONDARY_ACTION}
          >
            <Download className="h-5 w-5" aria-hidden />
            {t('settings:data.installButton')}
          </button>
        )
      }
    </SettingRow>
  );
};
