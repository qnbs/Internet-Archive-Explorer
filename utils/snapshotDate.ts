/**
 * A date in the web archive is written like the start of its time stamps: "2010" is a year,
 * "201006" a month and "20100614" a day. An empty text means no choice.
 */
export type DateChoice = string;

/** The archive began to save pages in 1996, so this finds the first copy of every page. */
export const FIRST_COPY = '19960101';
/** Without a date the archive answers with the newest copy. */
export const LAST_COPY = '';

const pad = (value: number) => String(value).padStart(2, '0');

/**
 * The middle of the chosen time. Every copy inside it is closer to that moment than any outside,
 * so the archive only names one from outside if there is none inside.
 */
export const middleOf = (choice: DateChoice): string => {
  if (!choice) return LAST_COPY;
  const year = Number(choice.slice(0, 4));
  const month = Number(choice.slice(4, 6));
  const day = Number(choice.slice(6, 8));
  let start = Date.UTC(year, 0);
  let end = Date.UTC(year + 1, 0);
  if (month) {
    start = Date.UTC(year, month - 1, day || 1);
    end = day ? Date.UTC(year, month - 1, day + 1) : Date.UTC(year, month);
  }
  return new Date((start + end) / 2).toISOString().replace(/\D/g, '').slice(0, 14);
};

/** What can be chosen within `choice`, between the first and the last copy. */
export const choicesWithin = (choice: DateChoice, first: string, last: string): DateChoice[] => {
  const isSaved = (part: DateChoice) =>
    part >= first.slice(0, part.length) && part <= last.slice(0, part.length);
  if (!choice) {
    const from = Number(first.slice(0, 4));
    const count = Number(last.slice(0, 4)) - from + 1;
    return Array.from({ length: Math.max(count, 0) }, (_, index) => String(from + index));
  }
  const month = Number(choice.slice(4, 6));
  const count = month ? new Date(Date.UTC(Number(choice.slice(0, 4)), month, 0)).getUTCDate() : 12;
  return Array.from({ length: count }, (_, i) => choice.slice(0, 6) + pad(i + 1)).filter(isSaved);
};

/** The archive counts in UTC. Local time could name the day, month or year before or after. */
export const formatChoice = (
  choice: DateChoice,
  language: string,
  month: 'long' | 'short' = 'long',
): string => {
  const date = new Date(
    Date.UTC(
      Number(choice.slice(0, 4)),
      Number(choice.slice(4, 6) || 1) - 1,
      Number(choice.slice(6, 8) || 1),
    ),
  );
  return date.toLocaleDateString(language, {
    timeZone: 'UTC',
    year: 'numeric',
    month: choice.length > 4 ? month : undefined,
    day: choice.length > 6 ? 'numeric' : undefined,
  });
};

/** Only the last part of a choice: "2010", "Jun" or "14". */
export const formatPart = (choice: DateChoice, language: string): string => {
  if (choice.length === 6) {
    const date = new Date(Date.UTC(2000, Number(choice.slice(4)) - 1, 1));
    return date.toLocaleDateString(language, { timeZone: 'UTC', month: 'short' });
  }
  return choice.length === 8 ? String(Number(choice.slice(6))) : choice;
};

export const formatTimeOfDay = (timestamp: string): string =>
  `${timestamp.slice(8, 10)}:${timestamp.slice(10, 12)} UTC`;
