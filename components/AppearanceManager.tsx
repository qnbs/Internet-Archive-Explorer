import { useAtomValue } from 'jotai';
import React, { useEffect, useRef } from 'react';
import { useLinkTarget } from '@/hooks/useLinkTarget';
import { ACCENT_COLORS, ACCENT_SHADES, toChannels } from '@/utils/accentColors';
import {
  accentColorAtom,
  disableAnimationsAtom,
  fontSizeAtom,
  highContrastModeAtom,
  layoutDensityAtom,
  resolvedThemeAtom,
  scrollbarColorAtom,
  underlineLinksAtom,
} from '../store';

/** Applies theme, accent color and accessibility settings to the whole page. */
export const AppearanceManager: React.FC = () => {
  const resolvedTheme = useAtomValue(resolvedThemeAtom);
  const disableAnimations = useAtomValue(disableAnimationsAtom);
  const highContrastMode = useAtomValue(highContrastModeAtom);
  const underlineLinks = useAtomValue(underlineLinksAtom);
  const fontSize = useAtomValue(fontSizeAtom);
  const layoutDensity = useAtomValue(layoutDensityAtom);
  const accentColor = useAtomValue(accentColorAtom);
  const scrollbarThumbColor = useAtomValue(scrollbarColorAtom);

  const previousThemeRef = useRef(resolvedTheme);
  useLinkTarget();

  useEffect(() => {
    const root = document.documentElement;

    if (previousThemeRef.current !== resolvedTheme) {
      root.classList.add('theme-transitioning');
    }

    // Apply theme class: 'dark', 'light', or 'sepia'
    root.classList.remove('dark', 'light', 'sepia');
    root.classList.add(resolvedTheme);
    previousThemeRef.current = resolvedTheme;
    const transitionTimeout = setTimeout(() => root.classList.remove('theme-transitioning'), 350);

    ACCENT_COLORS[accentColor]?.forEach((color, index) => {
      root.style.setProperty(`--accent-${ACCENT_SHADES[index]}`, toChannels(color));
    });
    root.style.setProperty('--scrollbar-thumb-color', scrollbarThumbColor);

    root.classList.toggle('no-animations', disableAnimations);
    root.classList.toggle('high-contrast', highContrastMode);
    root.classList.toggle('compact', layoutDensity === 'compact');
    document.body.classList.toggle('underline-links', underlineLinks);

    root.classList.toggle('text-small', fontSize === 'sm');
    root.classList.toggle('text-large', fontSize === 'lg');

    return () => clearTimeout(transitionTimeout);
  }, [
    resolvedTheme,
    disableAnimations,
    highContrastMode,
    underlineLinks,
    fontSize,
    layoutDensity,
    accentColor,
    scrollbarThumbColor,
  ]);

  return null;
};
