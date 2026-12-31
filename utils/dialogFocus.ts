const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), iframe';

/** The Tab key stops only once in a group of choices: at the chosen one. */
const isSkippedByTab = (element: HTMLElement, root: HTMLElement): boolean => {
  if (!element.matches('input[type="radio"]:not(:checked)')) return false;
  const name = JSON.stringify(element.getAttribute('name') ?? '');
  return root.querySelector(`input[type="radio"][name=${name}]:checked`) !== null;
};

const getFocusable = (root: HTMLElement | null): HTMLElement[] =>
  root
    ? [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (element) => element.tabIndex >= 0 && !isSkippedByTab(element, root),
      )
    : [];

/** At the end of a dialog the Tab key goes on at its beginning, and the other way round. */
export const keepFocusInside = (event: KeyboardEvent, root: HTMLElement | null) => {
  const focusable = getFocusable(root);
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (!first || !last) return;

  const edge = event.shiftKey ? first : last;
  const isOutside = !root?.contains(document.activeElement);
  if (document.activeElement === edge || isOutside) {
    (event.shiftKey ? last : first).focus();
    event.preventDefault();
  }
};

/** Leaves the focus where it is if that is inside already. `data-autofocus` marks what gets it. */
export const focusFirst = (root: HTMLElement | null) => {
  if (!root || root.contains(document.activeElement)) return;
  const preferred = root.querySelector<HTMLElement>('[data-autofocus]');
  (preferred ?? getFocusable(root)[0])?.focus();
};

/** For example after the element that had it is gone. */
export const isFocusNowhere = (): boolean => {
  const { activeElement, body } = document;
  return !activeElement?.isConnected || activeElement === body;
};
