import { useAtom, useSetAtom } from 'jotai';
import { useCallback } from 'react';
import { deferredPromptAtom, installRefusedAtAtom } from '@/store/pwa';
import { logger } from '@/utils/logger';

/** Recent iPads call themselves a Mac, but a Mac has no touch screen. */
export const isAppleMobile = (): boolean =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** `install` opens the question of the browser. Without one, only its menu can install the app. */
export const useInstallPrompt = () => {
  const [prompt, setPrompt] = useAtom(deferredPromptAtom);
  const setRefusedAt = useSetAtom(installRefusedAtAtom);
  const install = useCallback(async () => {
    if (!prompt) return;
    // The browser allows to ask only once with each prompt.
    setPrompt(null);
    try {
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;
      // A no is a no, wherever the question came from.
      if (outcome === 'dismissed') setRefusedAt(Date.now());
    } catch (error) {
      logger.warn('[PWA] The browser did not ask to install the app', error);
    }
  }, [prompt, setPrompt, setRefusedAt]);
  return { canInstall: prompt !== null, install };
};
