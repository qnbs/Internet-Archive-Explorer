import type { AccentColor } from '@/types';

export const ACCENT_SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;

/** From light to dark. Shades from 600 are readable on light pages, shades up to 400 on dark ones. */
export const ACCENT_COLORS: Readonly<Record<AccentColor, readonly string[]>> = {
  petrol: [
    '#e9f6f3',
    '#cfeae5',
    '#a5d8d0',
    '#6fd0c7',
    '#3db5ac',
    '#238880',
    '#147075',
    '#0e5a5e',
    '#0b4e52',
    '#0a4144',
    '#072e30',
  ],
  cyan: [
    '#ecfeff',
    '#cffafe',
    '#a5f3fd',
    '#67e8f9',
    '#22d3ee',
    '#0891b2',
    '#0b6e89',
    '#155e75',
    '#164e63',
    '#123f50',
    '#083344',
  ],
  emerald: [
    '#ecfdf5',
    '#d1fae5',
    '#a7f3d0',
    '#6ee7b7',
    '#34d399',
    '#059669',
    '#04724f',
    '#065f46',
    '#064e3b',
    '#053f30',
    '#022c22',
  ],
  rose: [
    '#fff1f2',
    '#ffe4e6',
    '#fecdd3',
    '#fda4af',
    '#fb7185',
    '#e11d48',
    '#be123c',
    '#9f1239',
    '#881337',
    '#6b0f2b',
    '#4c0519',
  ],
  violet: [
    '#f5f3ff',
    '#ede9fe',
    '#ddd6fe',
    '#c4b5fd',
    '#a78bfa',
    '#8b5cf6',
    '#6d34de',
    '#5b21b6',
    '#4c1d95',
    '#3d177a',
    '#2e1065',
  ],
};

/** `#0e5a5e` becomes `14 90 94`, the form Tailwind needs to add transparency. */
export const toChannels = (hex: string): string =>
  [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16)).join(' ');
