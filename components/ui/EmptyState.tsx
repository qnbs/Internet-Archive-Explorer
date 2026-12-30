import type React from 'react';
import { BrandLogo } from '@/components/BrandLogo';

interface EmptyStateProps {
  title: string;
  text?: string;
  /** One clear next step. */
  children?: React.ReactNode;
  isError?: boolean;
  /** Without the cassette, for a place next to something else, such as a form. */
  isCompact?: boolean;
  /** When it stands for the whole page. */
  isPage?: boolean;
  /** 3 within a dialog, whose title is the second level. */
  headingLevel?: 2 | 3;
}

/** For empty lists, errors and no connection: the cassette, what happened, and what to do. */
export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  text,
  children,
  isError,
  isCompact,
  isPage,
  headingLevel = 2,
}) => {
  const Heading = isPage ? 'h1' : (`h${headingLevel}` as const);
  return (
    <div
      role={isError ? 'alert' : undefined}
      className={`[overflow-wrap:anywhere] ${
        isCompact
          ? 'rounded-md border-l-[6px] border-stripe bg-raised p-4'
          : 'mx-auto flex max-w-md flex-col items-center px-4 py-10 text-center md:py-16 [@media(max-height:500px)]:py-2'
      }`}
    >
      {!isCompact && <BrandLogo className="mb-4 h-24 w-24 [@media(max-height:500px)]:h-16" />}
      <Heading className="text-xl font-bold text-ink">{title}</Heading>
      {text && <p className="mt-2 text-soft">{text}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
};
