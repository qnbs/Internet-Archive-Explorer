import type React from 'react';
import { createContext, useContext, useEffect, useRef } from 'react';
import { addDialogStep } from '@/store/appHistory';
import { focusFirst, isFocusNowhere, keepFocusInside } from '@/utils/dialogFocus';

interface UseModalFocusTrapProps {
  modalRef: React.RefObject<HTMLElement | null>;
  isOpen: boolean;
  onClose: () => void;
}

/** The history knows the dialogs of `modalAtom` already; all others tell it that they are open. */
export const IsKnownToHistory = createContext(false);

/** Open dialogs, last one on top. Only the top dialog reacts to keys. */
const openDialogs: symbol[] = [];

const isTopDialog = (id: symbol): boolean => openDialogs[openDialogs.length - 1] === id;

/**
 * What has the focus can go away, such as "Try again" once that worked. The focus would then be
 * nowhere. Returns what ends the watch.
 */
const watchFocus = (root: HTMLElement, id: symbol): (() => void) => {
  // Without anything to take it, the focus is still on what opened the dialog.
  let focused = root.contains(document.activeElement) ? document.activeElement : null;
  const note = ({ target }: FocusEvent) => {
    focused = target as Element;
  };
  const observer = new MutationObserver(() => {
    if (focused?.isConnected || !isTopDialog(id)) return;
    if (!focused || isFocusNowhere()) focusFirst(root);
  });
  root.addEventListener('focusin', note);
  observer.observe(root, { childList: true, subtree: true });
  return () => {
    root.removeEventListener('focusin', note);
    observer.disconnect();
  };
};

/** Puts the focus into the dialog and keeps it there. Returns what ends that. */
const holdFocus = (modalRef: React.RefObject<HTMLElement | null>, id: symbol): (() => void) => {
  let endWatch: (() => void) | undefined;
  // Lazy content and transitions need a moment before an element can take focus.
  const timeout = setTimeout(() => {
    const root = modalRef.current;
    if (!root) return;
    focusFirst(root);
    endWatch = watchFocus(root, id);
  }, 100);
  return () => {
    clearTimeout(timeout);
    endWatch?.();
  };
};

/** To where it was before a dialog, unless something else took it by now. */
const giveFocusBack = (to: HTMLElement | null) => {
  // The page itself can be gone by now, in tests.
  if (typeof document === 'undefined') return;
  if (!document.contains(to) || !isFocusNowhere()) return;
  // With another dialog still open, only an element inside a dialog may take the focus.
  if (openDialogs.length === 0 || to?.closest('[aria-modal="true"]')) to?.focus();
};

/** Adds a dialog on top and locks page scrolling. Returns the function that undoes both. */
const pushDialog = (id: symbol): (() => void) => {
  const previousFocus = document.activeElement as HTMLElement | null;
  openDialogs.push(id);
  document.body.style.overflow = 'hidden';

  return () => {
    openDialogs.splice(openDialogs.indexOf(id), 1);
    if (openDialogs.length === 0) document.body.style.overflow = '';
    setTimeout(() => giveFocusBack(previousFocus), 50);
  };
};

/**
 * Keeps keyboard focus inside an open dialog, closes it on Escape and on going back, locks page
 * scrolling, and gives focus back to where it was. `data-autofocus` marks the
 * element that receives focus first.
 */
export const useModalFocusTrap = ({ modalRef, isOpen, onClose }: UseModalFocusTrapProps) => {
  // Callers often pass a new function per render; that must not move the focus again.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  const isKnownToHistory = useContext(IsKnownToHistory);
  useEffect(() => {
    if (!isOpen || isKnownToHistory) return;
    return addDialogStep(() => onCloseRef.current());
  }, [isOpen, isKnownToHistory]);

  useEffect(() => {
    if (!isOpen) return;

    const id = Symbol('dialog');
    const removeDialog = pushDialog(id);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing || !isTopDialog(id)) return;
      if (event.key === 'Escape') onCloseRef.current();
      if (event.key === 'Tab') keepFocusInside(event, modalRef.current);
    };
    window.addEventListener('keydown', handleKeyDown);

    const letGo = holdFocus(modalRef, id);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      letGo();
      removeDialog();
    };
  }, [isOpen, modalRef]);
};
