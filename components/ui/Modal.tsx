import { X } from 'lucide-react';
import type React from 'react';
import { type CSSProperties, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '@/hooks/useLanguage';
import { IsKnownToHistory, useModalFocusTrap } from '@/hooks/useModalFocusTrap';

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
  isChoice?: boolean;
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
  /** Nothing in the body takes the focus, so the body itself does and can be scrolled by keys. */
  isTextOnly?: boolean;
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

function modalLayout(isChoice: boolean, colors: (typeof TONES)[ModalTone]) {
  if (isChoice) {
    return {
      overlay: 'items-end sm:items-center sm:p-4 sm:[@media(max-height:480px)]:p-2',
      panel: 'rounded-t-2xl pb-[env(safe-area-inset-bottom)] sm:rounded-[10px] sm:pb-0',
      panelStyle: { maxHeight: 'min(95%, 40rem)' } as React.CSSProperties,
      header: 'border-b-4 border-stripe bg-wall text-on-wall',
      close: 'text-on-wall hover:bg-wall-line focus-visible:outline-on-wall',
    };
  }
  return {
    // A phone held sideways has no height to spare around and inside the dialog.
    overlay: 'items-center p-2 sm:p-4 [@media(max-height:480px)]:p-2',
    panel: 'rounded-[10px]',
    panelStyle: undefined,
    header: `border-b ${colors.border}`,
    close: colors.close,
  };
}

export const Modal: React.FC<ModalProps> = ({
  onClose,
  title,
  children,
  size = 'md',
  isChoice = false,
  tone = 'surface',
  subtitle,
  leading,
  actions,
  footer,
  bodyClassName = 'p-4 sm:p-6 [@media(max-height:480px)]:py-3',
  describedBy,
  closeLabel,
  isTextOnly = false,
}) => {
  const { t } = useLanguage();
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const overlayStyle = useKeyboardSafeArea();
  const colors = TONES[tone];
  const layout = modalLayout(isChoice, colors);

  useModalFocusTrap({ modalRef: panelRef, isOpen: true, onClose });

  return createPortal(
    <div
      data-choice-layer={isChoice || undefined}
      className={`fixed inset-x-0 top-0 z-50 flex h-dvh justify-center bg-black/70 animate-fade-in motion-reduce:animate-none ${layout.overlay}`}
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
        className={`flex w-full flex-col overflow-hidden shadow-dialog ${SIZES[size]} ${colors.panel} ${layout.panel}`}
        style={layout.panelStyle}
      >
        <div
          className={`flex shrink-0 items-center gap-2 py-2 pl-4 pr-2 [@media(max-height:480px)]:py-0.5 ${layout.header}`}
        >
          {leading}
          <div className="min-w-0 flex-1">
            <h2
              id={titleId}
              className="line-clamp-5 hyphens-auto break-words [hyphenate-limit-chars:16_6_6] [@media(max-height:480px)]:line-clamp-2 font-title text-[17px] font-bold leading-tight sm:text-xl"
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
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-2 ${layout.close}`}
          >
            <X className="h-6 w-6" />
          </button>
        </div>
        <div
          tabIndex={isTextOnly ? 0 : undefined}
          className={`min-h-0 flex-1 overflow-y-auto overscroll-contain focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board ${bodyClassName}`}
        >
          {/* A dialog that opens from inside this one is a step of its own again. */}
          <IsKnownToHistory value={false}>{children}</IsKnownToHistory>
        </div>
        {footer && (
          <footer
            className={`flex shrink-0 flex-wrap items-center justify-end gap-3 border-t px-4 py-3 [@media(max-height:480px)]:py-1.5 ${colors.border}`}
          >
            {footer}
          </footer>
        )}
      </div>
    </div>,
    document.body,
  );
};
