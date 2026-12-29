import { Check, Download } from 'lucide-react';
import type React from 'react';
import { PRIMARY_ACTION } from '@/components/ui/formStyles';
import { isAppleMobile, useInstallPrompt } from '@/hooks/useInstallPrompt';
import { useLanguage } from '@/hooks/useLanguage';
import { Modal } from '../ui/Modal';

/** For browsers that let nobody but the user open their install question. */
const BrowserSteps: React.FC<{ browser: 'ios' | 'desktop' }> = ({ browser }) => {
  const { t } = useLanguage();
  return (
    <section>
      <h3 className="font-sans font-semibold">{t(`pwaModal:${browser}.title`)}</h3>
      <ol className="mt-2 list-decimal space-y-1 pl-5">
        <li>{t(`pwaModal:${browser}.step1`)}</li>
        <li>{t(`pwaModal:${browser}.step2`)}</li>
      </ol>
    </section>
  );
};

export const InstallModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useLanguage();
  const { canInstall, install } = useInstallPrompt();
  const start = async () => {
    await install();
    onClose();
  };

  return (
    <Modal
      title={t('pwaModal:title')}
      onClose={onClose}
      size="sm"
      isChoice
      isTextOnly
      footer={
        canInstall && (
          <button type="button" onClick={() => void start()} className={PRIMARY_ACTION}>
            <Download className="h-5 w-5" aria-hidden="true" />
            {t('pwaModal:installButton')}
          </button>
        )
      }
    >
      <div className="space-y-5">
        <ul className="space-y-2">
          {['window', 'start', 'offline'].map((benefit) => (
            <li key={benefit} className="flex items-start gap-3">
              <Check className="mt-0.5 h-5 w-5 shrink-0 text-link" aria-hidden="true" />
              {t(`pwaModal:benefits.${benefit}`)}
            </li>
          ))}
        </ul>
        {!canInstall && <BrowserSteps browser={isAppleMobile() ? 'ios' : 'desktop'} />}
      </div>
    </Modal>
  );
};
