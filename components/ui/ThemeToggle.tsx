/**
 * ThemeToggle — compact 3-cycle button for the header.
 * Cycles: light → dark → sepia → system → light …
 *
 * Also works as a "theme pill" that shows current theme with animated icon swap.
 */

import { useAtom } from 'jotai';
import { BookOpen, type LucideIcon, Monitor, Moon, Sun } from 'lucide-react';
import type React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { themeAtom } from '@/store/settings';
import type { Theme } from '@/types';

// ── Theme cycle order ─────────────────────────────────────────────────────────
const CYCLE: Theme[] = ['light', 'dark', 'sepia', 'system'];

const THEME_ICONS: Record<Theme, LucideIcon> = {
  light: Sun,
  dark: Moon,
  sepia: BookOpen,
  system: Monitor,
};

// ── Component ─────────────────────────────────────────────────────────────────
interface ThemeToggleProps {
  /** Show text label next to icon */
  showLabel?: boolean;
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ showLabel = false, className = '' }) => {
  const [theme, setTheme] = useAtom(themeAtom);

  const advance = () => {
    const next = CYCLE[(CYCLE.indexOf(theme) + 1) % CYCLE.length];
    setTheme(next);
  };

  const { t } = useLanguage();
  const ThemeIcon = THEME_ICONS[theme];
  const themeName = t(`header:themes.${theme}`);

  return (
    <button
      type="button"
      onClick={advance}
      className={[
        'relative inline-flex items-center justify-center gap-1.5',
        'h-11 min-w-11 px-3 rounded-md',
        'border border-edge text-ink hover:bg-page',
        'transition-colors duration-150',
        'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-board',
        className,
      ].join(' ')}
      aria-label={t('header:theme', { theme: themeName })}
      title={t('header:theme', { theme: themeName })}
    >
      {/* The key starts the animation again for each theme. */}
      <span key={theme} className="flex h-4 w-4 items-center justify-center animate-pop-in">
        <ThemeIcon className="h-4 w-4" aria-hidden="true" />
      </span>

      {showLabel && (
        <span className="text-left text-sm font-semibold leading-none">{themeName}</span>
      )}
    </button>
  );
};
