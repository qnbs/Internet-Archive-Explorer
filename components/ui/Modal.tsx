import type React from 'react';
import { type CSSProperties, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '@/hooks/useLanguage';
import { useModalFocusTrap } from '@/hooks/useModalFocusTrap';
import { CloseIcon } from '../Icons';

/**
 * The one dialog shell of the app.
 *
 * Header and footer keep their size, the body takes the rest and scrolls, and
 * the whole dialog stays inside the visible part of the screen, including the
 * space an on-screen keyboard leaves. Dialogs must not set their own fixed
 * overlay or height: that is what made content unreachable on phones.
 */

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

const SIZES: Record<ModalSize, string> = {
  sm: 'max-w-md max-h-full',
  md: 'max-w-2xl max-h-full',
  lg: 'max-w-4xl max-h-full',
  xl: 'max-w-6xl max-h-full md:h-full',
  full: 'h-full',
};

/** `media` is always dark, because films, games and scans are viewed on it. */
export type ModalTone = 'surface' | 'media';

const TONES: Record<ModalTone, { panel: string; border: string; close: string }> = {
  surface: {
    panel: 'bg-page text-ink',
    border: 'border-line',
    close: 'text-ink hover:bg-raised focus-visible:outline-board',
  },
  media: {
    panel: 'bg-gray-950 text-white',
    border: 'border-white/15',
    close: 'text-white/80 hover:bg-white/15 hover:text-white focus-visible:outline-white',
  },
};

export interface ModalProps {
  onClose: () => void;
  title: React.ReactNode;
  children: React.ReactNode;
  size?: ModalSize;
  tone?: ModalTone;
  /** Short text below the title. */
  subtitle?: React.ReactNode;
  /** Shown before the title, e.g. a favorite button. */
  leading?: React.ReactNode;
  /** Shown before the close button. */
  actions?: React.ReactNode;
  /** Stays visible below the scrolling body. */
  footer?: React.ReactNode;
  /** Replaces the default padding of the scrolling body. */
  bodyClassName?: string;
  /** Id of the element that describes the dialog. */
  describedBy?: string;
  closeLabel?: string;
}

/** Space left by the on-screen keyboard; `undefined` while nothing covers the page. */
function useKeyboardSafeArea(): CSSProperties | undefined {
  const [style, setStyle] = useState<CSSProperties>();

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => {
      const isZoomed = viewport.scale > 1.01;
      const isCovered = window.innerHeight - viewport.height > 80;
      setStyle(
        isCovered && !isZoomed ? { top: viewport.offsetTop, height: viewport.height } : undefined,
      );
    };
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, []);

  return style;
}

export const Modal: React.FC<ModalProps> = ({
  onClose,
  title,
  children,
  size = 'md',
  tone = 'surface',
  subtitle,
  leading,
  actions,
  footer,
  bodyClassName = 'p-4 sm:p-6',
  describedBy,
  closeLabel,
}) => {
  const { t } = useLanguage();
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const overlayStyle = useKeyboardSafeArea();
  const colors = TONES[tone];

  useModalFocusTrap({ modalRef: panelRef, isOpen: true, onClose });

  return createPortal(
    <div
      className="fixed inset-x-0 top-0 z-50 flex h-dvh items-center justify-center bg-black/70 p-2 animate-fade-in motion-reduce:animate-none sm:p-4"
      style={overlayStyle}
      onClick={(event) => {
        // React events bubble through portals to the component that opened the dialog.
        event.stopPropagation();
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={describedBy}
        className={`flex w-full flex-col overflow-hidden rounded-[10px] shadow-dialog ${SIZES[size]} ${colors.panel}`}
      >
        <header
          className={`flex shrink-0 items-center gap-2 border-b py-2 pl-4 pr-2 ${colors.border}`}
        >
          {leading}
          <div className="min-w-0 flex-1">
            <h2
              id={titleId}
              className="line-clamp-5 hyphens-auto break-words [@media(max-height:480px)]:line-clamp-2 font-title text-[17px] font-bold leading-tight sm:text-xl"
            >
              {title}
            </h2>
            {subtitle && <p className="truncate opacity-80">{subtitle}</p>}
          </div>
          {actions}
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel ?? t('common:close')}
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-2 ${colors.close}`}
          >
            <CloseIcon className="h-6 w-6" />
          </button>
        </header>
        <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain ${bodyClassName}`}>
          {children}
        </div>
        {footer && (
          <footer
            className={`flex shrink-0 flex-wrap items-center justify-end gap-3 border-t px-4 py-3 ${colors.border}`}
          >
            {footer}
          </footer>
        )}
      </div>
    </div>,
    document.body,
  );
};
