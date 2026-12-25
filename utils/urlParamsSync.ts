import type { SetURLSearchParams } from 'react-router-dom';

let pendingBaseFrom: string | null = null;
let pendingParams: URLSearchParams | null = null;

/**
 * Clears the same-commit pending patch buffer once React Router has committed
 * the updated search string to `useSearchParams()`.
 */
export function acknowledgeSearchParams(currentParamsString: string): void {
  if (pendingParams !== null && pendingParams.toString() === currentParamsString) {
    pendingBaseFrom = null;
    pendingParams = null;
  }
}

/**
 * Coordinates `setSearchParams` updates across independent URL-sync hooks
 * (`useUrlSync`, `useModalUrlSync`, `useSearchUrlSync`) within the same React commit.
 *
 * React Router's `useSearchParams` builds every update from the render-closure's
 * `searchParams` snapshot (even when passed a callback), so two hooks calling
 * `setSearchParams` in the same commit otherwise clobber each other's parameters.
 * Layering mutations against the shared in-commit buffer keeps disjoint parameters intact.
 */
export function patchSearchParams(
  currentSearchParams: URLSearchParams,
  setSearchParams: SetURLSearchParams,
  mutate: (params: URLSearchParams) => void,
  options: { replace?: boolean } = { replace: true },
): URLSearchParams {
  const currentString = currentSearchParams.toString();
  const hasSameCommitPending = pendingParams !== null && pendingBaseFrom === currentString;
  const base = hasSameCommitPending
    ? new URLSearchParams(pendingParams!)
    : new URLSearchParams(currentSearchParams);

  const before = base.toString();
  mutate(base);
  const after = base.toString();

  if (before !== after) {
    pendingBaseFrom = currentString;
    pendingParams = new URLSearchParams(base);
    setSearchParams(base, options);

    queueMicrotask(() => {
      if (pendingBaseFrom === currentString && pendingParams?.toString() === after) {
        pendingBaseFrom = null;
        pendingParams = null;
      }
    });
  }

  return base;
}
