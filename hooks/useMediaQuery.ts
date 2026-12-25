import { useSyncExternalStore } from 'react';

/** Tailwind `lg`: from here on lists and their detail pane fit side by side. */
export const WIDE_LAYOUT = '(min-width: 1024px)';

export const useMediaQuery = (query: string): boolean =>
  useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
