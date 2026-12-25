import type React from 'react';
import { takeLostFocus } from '@/utils/focus';

/**
 * A text the AI has just written, or wrote earlier today. The button is gone when a new one
 * arrives, so whoever pressed it goes on reading at the text.
 */
export const InsightText: React.FC<{ text: string; isFresh: boolean }> = ({ text, isFresh }) => (
  <p
    ref={isFresh ? takeLostFocus : undefined}
    tabIndex={-1}
    className="max-w-[66ch] rounded leading-relaxed outline-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-board"
  >
    {text}
  </p>
);
