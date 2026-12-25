import { useAtom } from 'jotai';
import type React from 'react';
import { useMemo } from 'react';
import {
  ArchiveLogoIcon,
  CheckIcon,
  DownloadIcon,
  PlusSquareIcon,
  ShareIOSIcon,
} from '@/components/Icons';
import { useLanguage } from '@/hooks/useLanguage';
import { deferredPromptAtom } from '@/store/pwa';
import { Modal } from '../ui/Modal';

export const InstallModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useLanguage();

  const [deferredPrompt, setDeferredPrompt] = useAtom(deferredPromptAtom);

  const isIOS = useMemo(() => /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    onClose();
  };

  const renderAction = () => {
    if (isIOS) {
      return (
        <div className="mt-6 text-left p-4 bg-gray-100 rounded-lg border border-gray-200 dark:bg-gray-700/50 dark:border-gray-600">
          <h3 className="font-semibold mb-3">{t('pwaModal:ios.title')}</h3>
          <ol className="space-y-3 text-sm">
            <li className="flex items-center gap-3">
              <span className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-gray-200 dark:bg-gray-600 rounded-md">
                <ShareIOSIcon className="w-5 h-5 text-accent-700 dark:text-accent-300" />
              </span>
              <span>{t('pwaModal:ios.step1')}</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-gray-200 dark:bg-gray-600 rounded-md">
                <PlusSquareIcon className="w-5 h-5 text-accent-700 dark:text-accent-300" />
              </span>
              <span>{t('pwaModal:ios.step2')}</span>
            </li>
          </ol>
        </div>
      );
    }

    if (deferredPrompt) {
      return (
        <button
          onClick={handleInstall}
          className="mt-6 w-full flex items-center justify-center gap-2 px-4 py-3 text-lg font-bold bg-accent-700 hover:bg-accent-600 text-white rounded-lg transition-colors shadow-lg"
          type="button"
        >
          <DownloadIcon />
          <span>{t('pwaModal:installButton')}</span>
        </button>
      );
    }

    // Desktop browsers (Chrome/Edge/Samsung) may suppress the native prompt.
    // Show a fallback hint that points users to the browser menu.
    return (
      <div className="mt-6 text-left p-4 bg-gray-100 rounded-lg border border-gray-200 dark:bg-gray-700/50 dark:border-gray-600">
        <h3 className="font-semibold mb-3">{t('pwaModal:desktop.title')}</h3>
        <ol className="space-y-3 text-sm">
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-gray-200 dark:bg-gray-600 rounded-md">
              <span className="text-accent-700 dark:text-accent-300 font-bold">1</span>
            </span>
            <span>{t('pwaModal:desktop.step1')}</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-gray-200 dark:bg-gray-600 rounded-md">
              <span className="text-accent-700 dark:text-accent-300 font-bold">2</span>
            </span>
            <span>{t('pwaModal:desktop.step2')}</span>
          </li>
        </ol>
      </div>
    );
  };

  return (
    <Modal title={t('pwaModal:title')} onClose={onClose} size="sm">
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-700">
          <ArchiveLogoIcon className="h-10 w-10 text-accent-700 dark:text-accent-400" />
        </div>
        <p className="text-gray-700 dark:text-gray-300">{t('pwaModal:description')}</p>
        <ul className="mt-6 space-y-2 text-left text-sm">
          <li className="flex items-start gap-3">
            <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-accent-700 dark:text-accent-400" />
            <span>{t('pwaModal:benefits.item1')}</span>
          </li>
          <li className="flex items-start gap-3">
            <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-accent-700 dark:text-accent-400" />
            <span>{t('pwaModal:benefits.item2')}</span>
          </li>
          <li className="flex items-start gap-3">
            <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-accent-700 dark:text-accent-400" />
            <span>{t('pwaModal:benefits.item3')}</span>
          </li>
        </ul>
        {renderAction()}
      </div>
    </Modal>
  );
};
