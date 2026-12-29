import { useAtom } from 'jotai';
import { useCallback } from 'react';
import { deferredPromptAtom } from '@/store/pwa';
import { logger } from '@/utils/logger';

/** Recent iPads call themselves a Mac, but a Mac has no touch screen. */
export const isAppleMobile = (): boolean =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** `install` opens the question of the browser. Without one, only its menu can install the app. */
export const useInstallPrompt = () => {
  const [prompt, setPrompt] = useAtom(deferredPromptAtom);
  const install = useCallback(async () => {
    if (!prompt) return;
    // The browser allows to ask only once with each prompt.
    setPrompt(null);
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch (error) {
      logger.warn('[PWA] The browser did not ask to install the app', error);
    }
  }, [prompt, setPrompt]);
  return { canInstall: prompt !== null, install };
};
