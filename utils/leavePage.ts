/** A page that did not go away after this time stays. */
const LIMIT_MS = 5000;

let leavingSince = Number.NEGATIVE_INFINITY;

/**
 * Loads the page again or goes to another one. Use this instead of calling `location` directly:
 * a dialog that closes at the same moment takes its history step away, and that would stop the
 * browser from leaving.
 */
export const leavePage = (leave: () => void): void => {
  leavingSince = performance.now();
  leave();
};

export const reloadPage = (): void => leavePage(() => window.location.reload());

export const isLeavingPage = (): boolean => performance.now() - leavingSince < LIMIT_MS;
