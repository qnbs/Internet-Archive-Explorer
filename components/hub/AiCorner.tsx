import { useAtomValue } from 'jotai';
import type React from 'react';
import { enableAiFeaturesAtom } from '@/store/settings';

interface AiCornerProps {
  title: string;
  text: string;
  children: React.ReactNode;
}

/** Stays closed until somebody wants it: every area works without AI. */
export const AiCorner: React.FC<AiCornerProps> = ({ title, text, children }) => {
  const isAiEnabled = useAtomValue(enableAiFeaturesAtom);
  if (!isAiEnabled) return null;
  return (
    <details className="rounded-lg border-2 border-line">
      <summary className="flex min-h-12 cursor-pointer flex-wrap items-baseline gap-x-3 rounded-md px-4 py-3 hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-board">
        <span className="font-bold">{title}</span>
        <span className="text-soft">{text}</span>
      </summary>
      <div className="space-y-6 border-t-2 border-line p-4">{children}</div>
    </details>
  );
};
