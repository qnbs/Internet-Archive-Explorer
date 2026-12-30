import { useAtomValue, useSetAtom } from 'jotai';
import { Funnel } from 'lucide-react';
import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useToast } from '@/contexts/ToastContext';
import { PALETTE_SHORTCUT } from '@/hooks/useCommandPaletteShortcut';
import { useLanguage } from '@/hooks/useLanguage';
import { useRandomGame } from '@/hooks/useRandomGame';
import { activeViewAtom } from '@/store/app';
import { gameFiltersAtom, randomGameAtom } from '@/store/games';
import { activeFilterCountAtom } from '@/store/search';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
import { BrandLogo } from './BrandLogo';
import { Icon } from './icons/Icon';
import { SearchBar } from './SearchBar';
import { FilterPanel } from './search/FilterPanel';
import { ThemeToggle } from './ui/ThemeToggle';

interface HeaderProps {
  onMenuClick: () => void;
  onHomeClick: () => void;
  onOpenCommandPalette: () => void;
}

const FOCUS = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2';
const SQUARE = `h-11 min-w-11 shrink-0 items-center justify-center rounded-md border border-edge text-ink hover:bg-raised focus-visible:outline-board ${FOCUS}`;

const PhoneTopBar: React.FC<Pick<HeaderProps, 'onMenuClick' | 'onHomeClick'>> = ({
  onMenuClick,
  onHomeClick,
}) => {
  const { t } = useLanguage();
  const wallButton = `rounded-md hover:bg-wall-line focus-visible:outline-brand-bright ${FOCUS}`;
  return (
    <div
      data-covers="top"
      className="sticky top-0 z-20 flex h-14 items-center justify-between bg-wall pl-2 pr-1.5 text-on-wall md:hidden"
    >
      <button
        type="button"
        onClick={onHomeClick}
        className={`flex h-11 items-center gap-2.5 px-2 ${wallButton}`}
      >
        <BrandLogo className="h-10 w-10 text-brand-bright" />
        <span className="whitespace-nowrap font-title text-[min(1.125rem,5.6vw)] font-bold">
          Archive Explorer
        </span>
      </button>
      <button
        type="button"
        onClick={onMenuClick}
        aria-label={t('sideMenu:openMenu')}
        aria-haspopup="dialog"
        className={`flex h-11 w-11 items-center justify-center ${wallButton}`}
      >
        <Icon name="menu" className="h-7 w-7" />
      </button>
    </div>
  );
};

const isInChoiceLayer = (target: EventTarget | null): boolean =>
  target instanceof Element && Boolean(target.closest('[data-choice-layer]'));

function useFilterDismiss(
  isOpen: boolean,
  wrapperRef: React.RefObject<HTMLDivElement | null>,
  onClose: () => void,
  onEscape: () => void,
) {
  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = (event: MouseEvent) => {
      if (isInChoiceLayer(event.target) || wrapperRef.current?.contains(event.target as Node)) {
        return;
      }
      // Leaving a field passes its text on. Not every browser does that for a field that is removed.
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      onClose();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || document.querySelector('[data-choice-layer]')) return;
      onEscape();
    };
    document.addEventListener('mousedown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen, wrapperRef, onClose, onEscape]);
}

const FilterButton: React.FC = () => {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const activeCount = useAtomValue(activeFilterCountAtom);

  const close = useCallback(() => setIsOpen(false), []);
  const closeAndFocusButton = useCallback(() => {
    setIsOpen(false);
    buttonRef.current?.focus();
  }, []);
  useFilterDismiss(isOpen, wrapperRef, close, closeAndFocusButton);

  return (
    <div
      ref={wrapperRef}
      className="relative"
      onBlur={({ currentTarget, relatedTarget }) => {
        // Without a new target the window lost the focus, or the pointer did it: see above.
        if (isInChoiceLayer(relatedTarget)) return;
        if (relatedTarget && !currentTarget.contains(relatedTarget)) setIsOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-label={
          activeCount > 0 ? t('header:filtersActive', { count: activeCount }) : t('header:filters')
        }
        className={`flex ${SQUARE}`}
      >
        <Funnel className="h-5 w-5" aria-hidden="true" />
      </button>
      {activeCount > 0 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded bg-label px-1 text-[13px] font-bold text-label-ink shadow-[inset_0_-2px_0_rgb(var(--stripe))]"
        >
          {activeCount}
        </span>
      )}
      {isOpen && <FilterPanel onClose={closeAndFocusButton} />}
    </div>
  );
};

/** In the Rec Room chance picks a game. */
const RandomGameButton: React.FC = () => {
  const { t } = useLanguage();
  const { addToast } = useToast();
  const filters = useAtomValue(gameFiltersAtom);
  const setRandomGame = useSetAtom(randomGameAtom);
  const { mutate, isPending } = useRandomGame();

  const currentFilters = useRef(filters);
  currentFilters.current = filters;

  const roll = () =>
    mutate(filters, {
      onSuccess: (game) => {
        // Somebody chose other filters in the meantime.
        if (currentFilters.current !== filters) return;
        if (!game) {
          addToast(t('recRoom:noGames'), 'info');
          return;
        }
        setRandomGame(game);
        window.scrollTo({ top: 0 });
      },
      onError: (error) => addToast(formatArchiveError(error, t), 'error'),
    });

  return (
    <button
      type="button"
      onClick={roll}
      disabled={isPending}
      aria-label={t('recRoom:surpriseMe')}
      className={`flex gap-2 px-2.5 font-bold disabled:opacity-60 ${SQUARE}`}
    >
      <Icon
        name="dice"
        className={`h-6 w-6 ${isPending ? 'animate-spin motion-reduce:animate-none' : ''}`}
      />
      <span className="hidden sm:inline">{t('recRoom:surpriseMe')}</span>
    </button>
  );
};

/**
 * Phone: the name and the menu stay in view, the search row scrolls away with the page.
 * From tablet width on, only the search row is needed, and it stays.
 */
export const Header: React.FC<HeaderProps> = ({ onOpenCommandPalette, ...phoneActions }) => {
  const { t } = useLanguage();
  const isInRecRoom = useAtomValue(activeViewAtom) === 'recroom';
  return (
    <>
      <PhoneTopBar {...phoneActions} />
      <header
        data-covers="top"
        className="z-20 flex items-center gap-2 bg-page px-4 pb-1 pt-3 sm:px-6 md:sticky md:top-0 md:pb-3"
      >
        <div className="min-w-0 flex-1">
          <SearchBar />
        </div>
        {isInRecRoom ? <RandomGameButton /> : <FilterButton />}
        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label={t('header:openCommandPalette')}
          title={t('header:openCommandPalette')}
          aria-keyshortcuts="Control+K Meta+K"
          className={`hidden gap-1.5 px-3 md:inline-flex ${SQUARE}`}
        >
          <Icon name="keyboard" className="h-5 w-5" />
          <kbd className="font-sans text-sm font-semibold">{PALETTE_SHORTCUT}</kbd>
        </button>
        <div className="hidden md:block">
          <ThemeToggle />
        </div>
      </header>
    </>
  );
};
