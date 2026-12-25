import type React from 'react';
import { ICON_PATHS, type IconName } from './iconPaths';

/** Decorative, so the button or link around it needs a name. */
export const Icon: React.FC<{ name: IconName; className?: string }> = ({
  name,
  className = 'h-6 w-6',
}) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    aria-hidden="true"
    focusable="false"
    className={`shrink-0 ${className}`}
  >
    <path d={ICON_PATHS[name]} fill="currentColor" fillRule="evenodd" />
  </svg>
);
