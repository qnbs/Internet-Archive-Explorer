/** Shared look of form fields and buttons in every theme, see DESIGN.md. */

const FOCUS =
  'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-board';

const ACTION = `inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 py-2 font-bold transition-colors duration-150 disabled:cursor-not-allowed ${FOCUS}`;

export const FIELD =
  'w-full min-h-11 rounded-md border-2 border-edge bg-field px-4 py-2 text-ink placeholder-soft focus:border-board focus:outline-none focus:ring-2 focus:ring-board';

export const FIELD_LABEL = 'mb-2 block text-sm font-semibold text-ink';

/** A row of a list that does something as a whole. */
export const LIST_ROW =
  'flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-md py-2 text-left hover:bg-raised active:bg-line focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board';

/** A small action below a find on a shelf. */
export const ROW_ACTION =
  'inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-md px-2 font-semibold text-link hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-2 focus-visible:outline-board';

/** The one main action of a view or dialog. */
export const PRIMARY_ACTION = `${ACTION} bg-stripe text-label-ink hover:brightness-110 disabled:bg-line disabled:text-soft disabled:hover:brightness-100`;

export const SECONDARY_ACTION = `${ACTION} border-2 border-edge text-ink hover:border-board hover:bg-raised disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50`;

/** One of several choices that all stay in sight. Set `aria-pressed`. */
export const TOGGLE = `inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-edge px-3 font-semibold text-ink hover:border-board hover:bg-raised aria-pressed:border-b-stripe aria-pressed:bg-label aria-pressed:text-label-ink ${FOCUS}`;
