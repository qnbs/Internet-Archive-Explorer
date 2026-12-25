/** For when the focused button is about to disappear and nothing next to it can take over. */
export const focusMainContent = () =>
  document.getElementById('main-content')?.focus({ preventScroll: true });
