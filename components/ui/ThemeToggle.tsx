/**
 * ThemeToggle — compact 3-cycle button for the header.
 * Cycles: light → dark → sepia → system → light …
 *
 * Also works as a "theme pill" that shows current theme with animated icon swap.
 */

import { useAtom } from 'jotai';
import React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { themeAtom } from '@/store/settings';
import type { Theme } from '@/types';

// ── Icons (inline to avoid bundle deps) ──────────────────────────────────────
const SunIcon: React.FC = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.343l-.707-.707M12 7a5 5 0 100 10A5 5 0 0012 7z"
    />
  </svg>
);

const MoonIcon: React.FC = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
    />
  </svg>
);

const SepiaIcon: React.FC = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
    />
  </svg>
);

const SystemIcon: React.FC = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2h-2"
    />
  </svg>
);

// ── Theme cycle order ─────────────────────────────────────────────────────────
const CYCLE: Theme[] = ['light', 'dark', 'sepia', 'system'];

const THEME_META: Record<Theme, { icon: React.ReactNode }> = {
  light: { icon: <SunIcon /> },
  dark: { icon: <MoonIcon /> },
  sepia: { icon: <SepiaIcon /> },
  system: { icon: <SystemIcon /> },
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
  const meta = THEME_META[theme];
  const themeName = t(`header:themes.${theme}`);

  return (
    <button
      type="button"
      onClick={advance}
      className={[
        'relative inline-flex items-center gap-1.5',
        'h-11 px-3 rounded-md',
        'border border-edge text-ink hover:border-board hover:bg-page',
        'transition-colors duration-150',
        'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-board',
        className,
      ].join(' ')}
      aria-label={t('header:theme', { theme: themeName })}
      title={t('header:theme', { theme: themeName })}
    >
      {/* The key starts the animation again for each theme. */}
      <span key={theme} className="flex h-4 w-4 items-center justify-center animate-pop-in">
        {meta.icon}
      </span>

      {showLabel && (
        <span className="text-left text-sm font-semibold leading-none">{themeName}</span>
      )}
    </button>
  );
};
