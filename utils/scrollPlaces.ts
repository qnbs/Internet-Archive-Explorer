import { logger } from '@/utils/logger';

/** Where the reader was on every page of this visit, by the key of its history step. */
const STORAGE_KEY = 'iae-scroll-places';
/** Older places are hardly asked for any more. */
const MAX_PLACES = 50;
/** Lists need a moment to grow back to their length. */
const LIMIT_MS = 5000;

const load = (): Map<string, number> => {
  try {
    return new Map(JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]'));
  } catch {
    return new Map();
  }
};

const places = load();

export const keepScrollPlace = (key: string, isLeaving = false): void => {
  places.delete(key);
  places.set(key, Math.round(window.scrollY));
  if (!isLeaving) return;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...places].slice(-MAX_PLACES)));
  } catch (error) {
    logger.warn('[History] places could not be kept', error);
  }
};

const USER_ACTIONS = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
let stop: () => void = () => undefined;

/** Scrolls to the kept place as soon as the page is long enough, unless the reader acts first. */
export const restoreScrollPlace = (key: string): void => {
  stop();
  const place = places.get(key) ?? 0;
  const deadline = performance.now() + LIMIT_MS;
  let frame = 0;
  stop = () => {
    cancelAnimationFrame(frame);
    for (const action of USER_ACTIONS) window.removeEventListener(action, stop);
  };
  for (const action of USER_ACTIONS) window.addEventListener(action, stop, { passive: true });
  const move = () => {
    const longest = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo(0, Math.min(place, Math.max(longest, 0)));
    if (longest >= place || performance.now() > deadline) stop();
    else frame = requestAnimationFrame(move);
  };
  frame = requestAnimationFrame(move);
};
