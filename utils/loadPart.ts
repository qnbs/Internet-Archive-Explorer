import { reloadPage } from '@/utils/leavePage';
import { logger } from '@/utils/logger';

const RELOADED_AT_KEY = 'app-reloaded-at';
const PAUSE_MS = 60_000;

/** One reload helps after an update. If it did not, another one would only start a circle. */
const mayReload = (): boolean => {
  if (!navigator.onLine) return false;
  try {
    const reloadedAt = Number(sessionStorage.getItem(RELOADED_AT_KEY));
    if (Date.now() - reloadedAt < PAUSE_MS) return false;
    sessionStorage.setItem(RELOADED_AT_KEY, String(Date.now()));
    return true;
  } catch {
    return false;
  }
};

/**
 * Loads a part of the app that has its own file. Every new version removes the files of the old
 * one, so an app that is still open can ask for a file that is gone. Then it loads itself again,
 * at the same address, and gets the new version.
 */
export const loadPart = async <Part>(load: () => Promise<Part>): Promise<Part> => {
  try {
    return await load();
  } catch (error) {
    if (!mayReload()) throw error;
    logger.warn('A part of the app is missing, so the app loads itself again', error);
    reloadPage();
    // The page is about to go away. Until then the loading picture stays.
    return new Promise<never>(() => undefined);
  }
};
