import { getDefaultStore, useAtomValue } from 'jotai';
import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { activeViewAtom, isValidView } from '@/store/app';
import type { View } from '@/types';
import { acknowledgeSearchParams, patchSearchParams } from '@/utils/urlParamsSync';

const VIEW_PARAM = 'view';
const DEFAULT_VIEW: View = 'explore';

/**
 * Keeps the URL `?view=` query parameter in sync with the active view using React Router.
 *
 * - On initial load the view is read from `?view=` by `getInitialActiveView()`.
 * - When the user navigates inside the app, only `?view=` is updated via
 *   `patchSearchParams` so other URL-sync hooks are never clobbered.
 * - Browser back/forward buttons update the active view atom only when `?view=` itself changes.
 */
export function useUrlSync(): void {
  const activeView = useAtomValue(activeViewAtom);
  const [searchParams, setSearchParams] = useSearchParams();
  const lastSynced = useRef<{ view: View; urlView: string | null; initialized: boolean }>({
    view: activeView,
    urlView: null,
    initialized: false,
  });

  useEffect(() => {
    acknowledgeSearchParams(searchParams.toString());

    const currentUrlView = searchParams.get(VIEW_PARAM);
    const viewFromUrl = currentUrlView ?? DEFAULT_VIEW;

    if (!lastSynced.current.initialized) {
      if (currentUrlView !== null && isValidView(viewFromUrl)) {
        if (viewFromUrl !== activeView) {
          getDefaultStore().set(activeViewAtom, viewFromUrl);
          // Strict Mode can repeat this effect before the atom update reaches this render.
          return;
        }
        lastSynced.current = { view: viewFromUrl, urlView: currentUrlView, initialized: true };
        return;
      }

      lastSynced.current = { view: activeView, urlView: currentUrlView, initialized: true };
      return;
    }

    const urlViewMatch = lastSynced.current.urlView === currentUrlView;
    const viewMatch = lastSynced.current.view === activeView;

    if (urlViewMatch && viewMatch) {
      return;
    }

    if (!urlViewMatch) {
      // URL `?view=` changed (back/forward, external navigation):
      // update the atom to match the URL when valid.
      if (isValidView(viewFromUrl)) {
        getDefaultStore().set(activeViewAtom, viewFromUrl);
        lastSynced.current = { view: viewFromUrl, urlView: currentUrlView, initialized: true };
      } else {
        lastSynced.current = { view: activeView, urlView: currentUrlView, initialized: true };
      }
      return;
    }

    // Atom changed: update only `?view=` in the URL.
    const expectedUrlView = activeView === DEFAULT_VIEW ? null : activeView;
    lastSynced.current = { view: activeView, urlView: expectedUrlView, initialized: true };
    patchSearchParams(
      searchParams,
      setSearchParams,
      (params) => {
        if (activeView === DEFAULT_VIEW) {
          params.delete(VIEW_PARAM);
        } else {
          params.set(VIEW_PARAM, activeView);
        }
      },
      { replace: true },
    );
  }, [activeView, searchParams, setSearchParams]);
}
