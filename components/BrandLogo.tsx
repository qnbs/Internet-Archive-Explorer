import type React from 'react';

/**
 * The project logo: a curious cassette. Decorative, so name the app next to it.
 * The drawing is defined in scripts/generate-brand-assets.mjs.
 */
export const BrandLogo: React.FC<{ className?: string }> = ({ className = 'h-8 w-8' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 64 64"
    aria-hidden="true"
    focusable="false"
    className={`shrink-0 text-brand-body dark:text-brand-bright ${className}`}
  >
    <rect x="2" y="10" width="60" height="44" rx="6" fill="currentColor" />
    <path
      d="M7 17.500a2.500 2.500 0 0 1 2.500-2.500h45a2.500 2.500 0 0 1 2.500 2.500V41H7z"
      className="fill-brand-label"
    />
    <path d="M7 36.500h50V41H7z" className="fill-brand-stripe" />
    <rect
      x="11.500"
      y="18"
      width="27"
      height="1.300"
      rx=".650"
      fillOpacity=".4"
      className="fill-brand-ink"
    />
    <rect x="11" y="21.500" width="42" height="17" rx="8.500" className="fill-brand-ink" />
    <circle cx="21" cy="30" r="7" className="fill-brand-eye" />
    <circle cx="23.2" cy="28.3" r="3.4" className="fill-brand-ink" />
    <circle cx="43" cy="30" r="7" className="fill-brand-eye" />
    <circle cx="45.2" cy="28.3" r="3.4" className="fill-brand-ink" />
    <path d="M13 54l2.500-8h33l2.500 8z" className="fill-brand-tile dark:fill-brand-deep" />
    <circle cx="21" cy="50.2" r="1.5" fill="currentColor" />
    <circle cx="28" cy="50.2" r="1.9" fill="currentColor" />
    <circle cx="36" cy="50.2" r="1.9" fill="currentColor" />
    <circle cx="43" cy="50.2" r="1.5" fill="currentColor" />
  </svg>
);
