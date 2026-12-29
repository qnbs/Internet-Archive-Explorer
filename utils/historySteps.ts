import type { Profile, View } from '@/types';
import { differOnlyInWords } from '@/utils/appAddress';

/** A profile, and the area that its own back button leads to. */
export interface OpenProfile {
  profile: Profile;
  returnView: View | undefined;
}

/** What this app keeps with every step of the browser history. */
export interface Step {
  key: string;
  index: number;
  /** The page below the dialogs, see `pageKey()`. Empty before the first address is written. */
  page: string;
  /** For every open dialog the step it was opened from. */
  below: { index: number; page: string }[];
  /** The dialog of `modalAtom`, see `dialogName()`. */
  dialog: string | null;
  /** The search is still being typed. */
  isTyping: boolean;
  profile: OpenProfile | null;
}

/** What the current step should say. */
export interface Target extends Pick<Step, 'page' | 'dialog' | 'profile'> {
  url: string;
  /** How many dialogs are open. */
  depth: number;
}

export type Move =
  | { how: 'push' | 'replace'; isTyping?: boolean }
  /** Back to the step that a closed dialog was opened from. */
  | { how: 'return'; index: number };

const STATE_KEY = 'archiveExplorer';

const newKey = (index: number) => `${Date.now()}-${index}`;

export const firstStep = (): Step => ({
  key: newKey(0),
  index: 0,
  page: '',
  below: [],
  dialog: null,
  isTyping: false,
  profile: null,
});

/** The step the browser is at, or null if this app did not write it. */
export const readStep = (): Step | null => window.history.state?.[STATE_KEY] ?? null;

export const toState = (step: Step) => ({ [STATE_KEY]: step });

/** A link to a place on the page, such as "Skip to main content", is a step of its own. */
export const samePageStep = (step: Step): Step => {
  const index = step.index + 1;
  return { ...step, key: newKey(index), index };
};

export const nextStep = (step: Step, target: Target, move: Move): Step => {
  const isPush = move.how === 'push';
  const index = step.index + (isPush ? 1 : 0);
  const below = step.below.slice(0, target.depth);
  while (below.length < target.depth) below.push({ index: step.index, page: step.page });
  return {
    key: isPush ? newKey(index) : step.key,
    index,
    page: target.page,
    below,
    dialog: target.dialog,
    isTyping: 'isTyping' in move && move.isTyping === true,
    profile: target.profile,
  };
};

const changePage = (step: Step, target: Target, isSent: boolean): Move => {
  // A page that opens from a dialog takes its place, so that back does not open the dialog again.
  if (target.depth > 0) return { how: 'replace' };
  const isTyping = !isSent && differOnlyInWords(step.page, target.page);
  return { how: isTyping && step.isTyping ? 'replace' : 'push', isTyping };
};

/** What has to happen so that the step says what the app shows. `isSent`: a search was sent off. */
export const moveTo = (step: Step, target: Target, isSent: boolean): Move | null => {
  const depth = step.below.length;
  const isSamePage = target.page === step.page;
  if (target.depth > depth) return { how: 'push' };
  if (target.depth < depth) {
    const origin = step.below[target.depth];
    return origin.page === target.page
      ? { how: 'return', index: origin.index }
      : { how: 'replace' };
  }
  if (!isSamePage) return changePage(step, target, isSent);
  if (target.dialog !== step.dialog) return { how: 'push' };
  return isSent && step.isTyping ? { how: 'replace' } : null;
};
