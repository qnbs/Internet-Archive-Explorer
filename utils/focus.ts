/** For when the focused button is about to disappear and nothing next to it can take over. */
export const focusMainContent = () =>
  document.getElementById('main-content')?.focus({ preventScroll: true });

/**
 * For the `ref` of what replaces a pressed button: takes the focus, unless it is somewhere else.
 * The element needs `tabIndex={-1}`.
 */
export const takeLostFocus = (node: HTMLElement | null): void => {
  if (document.activeElement === document.body) node?.focus();
};
