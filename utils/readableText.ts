/** Shorter lines end on purpose: headings, verses, addresses. */
const FULL_LINE = 45;

/**
 * Scanned books and old text files break every line where the page ended. Joins those lines, so
 * that a text fills the screen it is read on. Paragraphs, verses and tables keep their lines.
 */
export const joinBrokenLines = (text: string): string => {
  const lines = text.split(/\r?\n/);
  let joined = lines[0];
  for (let index = 1; index < lines.length; index += 1) {
    const before = lines[index - 1].trimEnd();
    const line = lines[index];
    const isBroken = before.length >= FULL_LINE && /^[^\s\-*•|]/.test(line);
    if (!isBroken) joined += `\n${line}`;
    else if (/\p{L}-$/u.test(before) && /^\p{Ll}/u.test(line)) {
      joined = joined.trimEnd().slice(0, -1) + line;
    } else joined = `${joined.trimEnd()} ${line}`;
  }
  return joined;
};
