/** For when the focused button is about to disappear and nothing next to it can take over. */
export const focusMainContent = () =>
  document.getElementById('main-content')?.focus({ preventScroll: true });

/**
 * For the `ref` of what replaces a pressed button: takes the focus, unless it is somewhere else.
 * On a page that has just been opened nothing was pressed yet, and nothing is lost. Browsers that
 * cannot tell (Firefox before 120) take it anyway: losing it after every click would be worse.
 * The element needs `tabIndex={-1}`.
 */
export const takeLostFocus = (node: HTMLElement | null, options?: FocusOptions): void => {
  const isFresh = navigator.userActivation?.hasBeenActive === false;
  if (!isFresh && document.activeElement === document.body) node?.focus(options);
};

/** The same next to a text that somebody reads: the page stays where it is. */
export const takeLostFocusInPlace = (node: HTMLElement | null): void =>
  takeLostFocus(node, { preventScroll: true });
