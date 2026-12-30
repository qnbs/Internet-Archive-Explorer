import type React from 'react';

/** A section title on the label strip, the signature of the app. */
export const LabelHeading: React.FC<{ children: React.ReactNode; level?: 2 | 3 }> = ({
  children,
  level = 2,
}) => {
  const Heading = level === 3 ? 'h3' : 'h2';
  return (
    <Heading className="min-w-0 rounded-t-[3px] bg-label px-3 pb-3 pt-2 text-lg font-bold text-label-ink shadow-[inset_0_-5px_0_rgb(var(--stripe))] md:px-4 md:text-xl">
      {children}
    </Heading>
  );
};
