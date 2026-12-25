/** Shared look of form fields and dialog buttons in light and dark mode. */

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-800';

export const FIELD =
  'w-full rounded-lg border-2 border-gray-300 bg-white px-4 py-2 text-gray-900 placeholder-gray-500 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400';

export const FIELD_LABEL = 'mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300';

export const PRIMARY_ACTION = `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-accent-700 px-4 py-2 font-semibold text-white transition-colors hover:bg-accent-600 disabled:cursor-not-allowed disabled:bg-gray-500 ${FOCUS}`;

export const SECONDARY_ACTION = `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-gray-100 px-4 py-2 font-semibold text-gray-800 transition-colors hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600 ${FOCUS}`;
