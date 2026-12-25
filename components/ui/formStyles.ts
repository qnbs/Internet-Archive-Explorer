/** Shared look of form fields and buttons in every theme, see DESIGN.md. */

const FOCUS =
  'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-board';

const ACTION = `inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 py-2 font-bold transition-colors duration-150 disabled:cursor-not-allowed ${FOCUS}`;

export const FIELD =
  'w-full min-h-11 rounded-md border-2 border-edge bg-field px-4 py-2 text-ink placeholder-soft focus:border-board focus:outline-none focus:ring-2 focus:ring-board';

export const FIELD_LABEL = 'mb-2 block text-sm font-semibold text-ink';

/** The one main action of a view or dialog. */
export const PRIMARY_ACTION = `${ACTION} bg-stripe text-label-ink hover:brightness-110 disabled:bg-line disabled:text-soft disabled:hover:brightness-100`;

export const SECONDARY_ACTION = `${ACTION} border-2 border-edge text-ink hover:border-board hover:bg-raised disabled:opacity-50`;
