import type React from 'react';

/** The six kinds of finds as objects, built like the logo: a shell, a label and an orange stripe. */
const OBJECTS = {
  film: {
    viewBox: '4 2 58 54',
    shape: (
      <>
        <circle cx="32" cy="30" r="26" className="fill-brand-label" />
        <circle cx="32" cy="15" r="6.4" className="fill-brand-ink" />
        <circle cx="46.27" cy="25.36" r="6.4" className="fill-brand-ink" />
        <circle cx="40.82" cy="42.14" r="6.4" className="fill-brand-ink" />
        <circle cx="23.18" cy="42.14" r="6.4" className="fill-brand-ink" />
        <circle cx="17.73" cy="25.36" r="6.4" className="fill-brand-ink" />
        <circle cx="32" cy="30" r="4" className="fill-brand-stripe" />
        <path d="M32 56h28v-4H45z" className="fill-brand-label" />
        <rect x="32" y="52" width="28" height="4" className="fill-brand-label" />
      </>
    ),
  },
  audio: {
    viewBox: '0 8 64 48',
    shape: (
      <>
        <rect x="2" y="10" width="60" height="44" className="fill-brand-bright" rx="6" />
        <path
          d="M7 17.500a2.500 2.500 0 0 1 2.500-2.500h45a2.500 2.500 0 0 1 2.500 2.500V41H7z"
          className="fill-brand-label"
        />
        <rect x="7" y="36.5" width="50" height="4.5" className="fill-brand-stripe" />
        <rect
          x="11.5"
          y="18"
          width="27"
          height="1.3"
          className="fill-brand-ink"
          fillOpacity="0.45"
          rx="0.6"
        />
        <rect x="11" y="21.5" width="42" height="17" className="fill-brand-ink" rx="8.5" />
        <circle cx="21" cy="30" r="7" className="fill-brand-eye" />
        <circle cx="23.2" cy="28.3" r="3.4" className="fill-brand-ink" />
        <circle cx="43" cy="30" r="7" className="fill-brand-eye" />
        <circle cx="45.2" cy="28.3" r="3.4" className="fill-brand-ink" />
        <path d="M13 54l2.500-8h33l2.500 8z" className="fill-brand-deep" />
        <circle cx="21" cy="50.2" r="1.5" className="fill-brand-bright" />
        <circle cx="28" cy="50.2" r="1.9" className="fill-brand-bright" />
        <circle cx="36" cy="50.2" r="1.9" className="fill-brand-bright" />
        <circle cx="43" cy="50.2" r="1.5" className="fill-brand-bright" />
      </>
    ),
  },
  game: {
    viewBox: '4 4 56 52',
    shape: (
      <>
        <path
          d="M10 6h44a4 4 0 0 1 4 4v38h-6v8H12v-8H6V10a4 4 0 0 1 4-4z"
          className="fill-brand-bright"
        />
        <rect x="13" y="12" width="38" height="25" className="fill-brand-label" rx="2" />
        <rect x="13" y="32" width="38" height="5" className="fill-brand-stripe" />
        <rect x="18" y="16" width="28" height="12" className="fill-brand-ink" rx="1" />
        <rect x="22" y="22" width="4" height="4" className="fill-brand-stripe" />
        <rect x="28" y="18" width="4" height="4" className="fill-brand-eye" />
        <rect x="38" y="22" width="4" height="4" className="fill-brand-bright" />
        <rect x="18" y="49" width="3.5" height="7" className="fill-brand-deep" />
        <rect x="24" y="49" width="3.5" height="7" className="fill-brand-deep" />
        <rect x="30" y="49" width="3.5" height="7" className="fill-brand-deep" />
        <rect x="36" y="49" width="3.5" height="7" className="fill-brand-deep" />
        <rect x="42" y="49" width="3.5" height="7" className="fill-brand-deep" />
      </>
    ),
  },
  books: {
    viewBox: '4 0 56 56',
    shape: (
      <>
        <rect x="6" y="8" width="13" height="48" className="fill-brand-stripe" rx="2" />
        <rect x="6" y="14" width="13" height="5" className="fill-brand-label" />
        <rect x="6" y="46" width="13" height="3" className="fill-brand-label" />
        <rect x="20" y="2" width="15" height="54" className="fill-brand-label" rx="2" />
        <rect x="20" y="9" width="15" height="12" className="fill-brand-ink" />
        <rect x="20" y="46" width="15" height="4" className="fill-brand-stripe" />
        <g transform="rotate(9 44 56)">
          <rect x="37" y="10" width="13" height="46" className="fill-brand-bright" rx="2" />
          <rect x="37" y="17" width="13" height="5" className="fill-brand-label" />
          <rect x="37" y="45" width="13" height="3" className="fill-brand-label" />
        </g>
      </>
    ),
  },
  image: {
    viewBox: '3 4 54 52',
    shape: (
      <>
        <rect x="5" y="6" width="50" height="50" className="fill-brand-label" rx="5" />
        <rect x="13" y="16" width="34" height="27" className="fill-brand-ink" rx="2" />
        <circle cx="38" cy="23" r="4.5" className="fill-brand-stripe" />
        <path d="M13 43l11-14 8 9 5-5 10 10z" className="fill-brand-bright" />
        <rect
          x="13"
          y="48.5"
          width="22"
          height="2"
          className="fill-brand-ink"
          fillOpacity="0.45"
          rx="1"
        />
        <rect x="40" y="48" width="7" height="3" className="fill-brand-stripe" />
      </>
    ),
  },
  web: {
    viewBox: '2 6 60 50',
    shape: (
      <>
        <rect x="4" y="8" width="56" height="48" className="fill-brand-bright" rx="5" />
        <rect x="9" y="20" width="46" height="31" className="fill-brand-label" rx="2" />
        <circle cx="11" cy="14" r="2" className="fill-brand-ink" />
        <circle cx="18" cy="14" r="2" className="fill-brand-ink" />
        <rect x="26" y="11.5" width="29" height="5" className="fill-brand-label" rx="2.5" />
        <rect x="14" y="26" width="20" height="3" className="fill-brand-ink" rx="1" />
        <rect
          x="14"
          y="32"
          width="30"
          height="2.5"
          className="fill-brand-ink"
          fillOpacity="0.45"
          rx="1"
        />
        <rect
          x="14"
          y="37"
          width="26"
          height="2.5"
          className="fill-brand-ink"
          fillOpacity="0.45"
          rx="1"
        />
        <rect x="9" y="46" width="46" height="5" className="fill-brand-stripe" />
      </>
    ),
  },
};

export type MediaObjectName = keyof typeof OBJECTS;

/** Decorative, so the name must stand next to it. */
export const MediaObject: React.FC<{ name: MediaObjectName; className?: string }> = ({
  name,
  className,
}) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox={OBJECTS[name].viewBox}
    aria-hidden="true"
    focusable="false"
    className={className}
  >
    {OBJECTS[name].shape}
  </svg>
);
