import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { Download } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { Notice } from '@/components/ui/Notice';
import { isAppleMobile, useInstallPrompt } from '@/hooks/useInstallPrompt';
import { useLanguage } from '@/hooks/useLanguage';
import { modalAtom } from '@/store/app';
import { installRefusedAtAtom, isAppInstalledAtom } from '@/store/pwa';

const MONTH_MS = 30 * 24 * 60 * 60 * 1000;
/** First the page, then the offer. */
const DELAY_MS = 1500;

const InstallBanner: React.FC = () => {
  const { t } = useLanguage();
  const { canInstall, install } = useInstallPrompt();
  const isInstalled = useAtomValue(isAppInstalledAtom);
  const [refusedAt, setRefusedAt] = useAtom(installRefusedAtAtom);
  const setModal = useSetAtom(modalAtom);
  const [isDue, setIsDue] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsDue(true), DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  const isPossible = !isInstalled && (canInstall || isAppleMobile());
  if (!isDue || !isPossible || Date.now() - refusedAt < MONTH_MS) return null;

  const later = () => setRefusedAt(Date.now());
  const start = () => {
    later();
    if (canInstall) void install();
    else setModal({ type: 'pwaInstall' });
  };
  return (
    <Notice
      role="region"
      aria-label={t('installBanner:title')}
      icon={<Download />}
      title={t('installBanner:title')}
      text={t('installBanner:description')}
      onDismiss={later}
    >
      <button type="button" onClick={start} className={SECONDARY_ACTION}>
        {t(canInstall ? 'installBanner:install' : 'installBanner:showHow')}
      </button>
    </Notice>
  );
};

export default InstallBanner;
