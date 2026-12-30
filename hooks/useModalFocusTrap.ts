import type React from 'react';
import { createContext, useContext, useEffect, useRef } from 'react';
import { addDialogStep } from '@/store/appHistory';

interface UseModalFocusTrapProps {
  modalRef: React.RefObject<HTMLElement | null>;
  isOpen: boolean;
  onClose: () => void;
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), iframe';

/** The history knows the dialogs of `modalAtom` already; all others tell it that they are open. */
export const IsKnownToHistory = createContext(false);

/** Open dialogs, last one on top. Only the top dialog reacts to keys. */
const openDialogs: symbol[] = [];

/** The Tab key stops only once in a group of choices: at the chosen one. */
const isSkippedByTab = (element: HTMLElement, root: HTMLElement): boolean => {
  if (!element.matches('input[type="radio"]:not(:checked)')) return false;
  const name = JSON.stringify(element.getAttribute('name') ?? '');
  return root.querySelector(`input[type="radio"][name=${name}]:checked`) !== null;
};

const getFocusable = (root: HTMLElement | null): HTMLElement[] =>
  root
    ? [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (element) =>
          (!root.closest('[data-choice-layer]') || element.tabIndex >= 0) &&
          !isSkippedByTab(element, root),
      )
    : [];

const keepFocusInside = (event: KeyboardEvent, root: HTMLElement | null) => {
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

const focusFirst = (root: HTMLElement | null) => {
  if (!root || root.contains(document.activeElement)) return;
  const preferred = root.querySelector<HTMLElement>('[data-autofocus]');
  (preferred ?? getFocusable(root)[0])?.focus();
};

/** Adds a dialog on top and locks page scrolling. Returns the function that undoes both. */
const pushDialog = (id: symbol): (() => void) => {
  const previousFocus = document.activeElement as HTMLElement | null;
  openDialogs.push(id);
  document.body.style.overflow = 'hidden';

  return () => {
    openDialogs.splice(openDialogs.indexOf(id), 1);
    if (openDialogs.length === 0) document.body.style.overflow = '';
    setTimeout(() => {
      if (typeof document === 'undefined' || !previousFocus?.isConnected) return;
      if (previousFocus.ownerDocument !== document) return;
      if (document.activeElement !== document.body && document.activeElement?.isConnected) return;
      // With another dialog still open, only an element inside a dialog may take the focus.
      if (openDialogs.length === 0 || previousFocus.closest('[aria-modal="true"]')) {
        previousFocus.focus();
      }
    }, 50);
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
      if (event.isComposing || openDialogs[openDialogs.length - 1] !== id) return;
      if (event.key === 'Escape') onCloseRef.current();
      if (event.key === 'Tab') keepFocusInside(event, modalRef.current);
    };
    window.addEventListener('keydown', handleKeyDown);

    // Lazy content and transitions need a moment before an element can take focus.
    const focusTimeout = setTimeout(() => focusFirst(modalRef.current), 100);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(focusTimeout);
      removeDialog();
    };
  }, [isOpen, modalRef]);
};
