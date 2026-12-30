type Click = Pick<MouseEvent, 'button' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey'>;

/** Any other click opens a link in a new tab or window, or saves it. The app leaves it alone. */
export const isPlainClick = ({ button, altKey, ctrlKey, metaKey, shiftKey }: Click): boolean =>
  button === 0 && ![altKey, ctrlKey, metaKey, shiftKey].some(Boolean);
