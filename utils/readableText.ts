/** Shorter lines end on purpose: headings, verses, addresses. */
const FULL_LINE = 45;

/** Lines that begin like an entry of a list, or hold the columns of a table, stand on their own. */
const OWN_LINE = /^(?:[\s\-*•|]|\d{1,3}[.)]\s)|\||\t|\S {3,}\S/;

/**
 * Scanned books and old text files break every line where the page ended. Joins those lines, so
 * that a text fills the screen it is read on. Paragraphs, verses and tables keep their lines.
 */
export const joinBrokenLines = (text: string): string => {
  const lines = text.split(/\r?\n/);
  // Pieces instead of one growing text: a whole book has to be ready at once.
  const pieces: string[] = [];
  lines.forEach((line, index) => {
    const next = lines[index + 1];
    const end = line.trimEnd();
    const isBroken = end.length >= FULL_LINE && !!next && !OWN_LINE.test(next);
    if (!isBroken) pieces.push(line, next === undefined ? '' : '\n');
    else if (!/\p{L}-$/u.test(end)) pieces.push(end, ' ');
    // `Donau-` and `Dampfschiff` keep their hyphen, `well-` and `known` were one word.
    else if (/^\p{Ll}/u.test(next)) pieces.push(end.slice(0, -1));
    else pieces.push(end, /^\p{Lu}/u.test(next) ? '' : ' ');
  });
  return pieces.join('');
};
