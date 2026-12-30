/** A stretch of a text, from `start` up to `end`. */
export interface Stretch {
  start: number;
  end: number;
}

/** Longer ones are cut: some voices give up after about fifteen seconds. */
const MOST_LETTERS = 220;

const trimmed = (text: string, start: number, end: number): Stretch | null => {
  const piece = text.slice(start, end);
  // Lines of dots, dashes or stars are not worth a word.
  if (!/[\p{L}\p{N}]/u.test(piece)) return null;
  return {
    start: start + piece.length - piece.trimStart().length,
    end: end - (piece.length - piece.trimEnd().length),
  };
};

/** The paragraphs of a text that have something to say. */
export const paragraphsOf = (text: string): Stretch[] => {
  const found: Stretch[] = [];
  let start = 0;
  const add = (end: number) => {
    const paragraph = trimmed(text, start, end);
    if (paragraph) found.push(paragraph);
  };
  for (const gap of text.matchAll(/\n[^\S\n]*\n\s*/g)) {
    add(gap.index);
    start = gap.index + gap[0].length;
  }
  add(text.length);
  return found;
};

const cut = (text: string, { start, end }: Stretch): Stretch[] => {
  const pieces: Stretch[] = [];
  let from = start;
  while (end - from > MOST_LETTERS) {
    const part = text.slice(from, from + MOST_LETTERS);
    const comma = Math.max(...[', ', '; ', ': ', '\n'].map((mark) => part.lastIndexOf(mark)));
    const space = part.lastIndexOf(' ');
    const at = [comma, space].find((place) => place > MOST_LETTERS / 3) ?? MOST_LETTERS - 1;
    pieces.push({ start: from, end: from + at + 1 });
    from += at + 1;
  }
  return [...pieces, { start: from, end }];
};

/** "Mr.", "No.", "z. B.": after a word this short a full stop rarely ends a sentence. */
const ENDS_SHORT = /(?<!\p{L})(\p{L}{1,2}|Mrs|Prof|Capt|Rev|bzw|usw|etc)\.\s*$/u;

const sentenceEnds = (paragraph: string, language?: string): number[] => {
  if ('Segmenter' in Intl) {
    const segments = new Intl.Segmenter(language, { granularity: 'sentence' }).segment(paragraph);
    return [...segments].map(({ index, segment }) => index + segment.length);
  }
  const ends = [...paragraph.matchAll(/[.!?…]["'”’»)]*\s+/g)].map(
    (end) => end.index + end[0].length,
  );
  return [...ends, paragraph.length];
};

/** The sentences of a paragraph, in pieces that a voice gets through. */
export const sentencesOf = (text: string, paragraph: Stretch, language?: string): Stretch[] => {
  const whole = text.slice(paragraph.start, paragraph.end);
  const ends = sentenceEnds(whole, language).filter(
    (end) => end === whole.length || !ENDS_SHORT.test(whole.slice(Math.max(end - 12, 0), end)),
  );
  let from = paragraph.start;
  return ends.flatMap((end) => {
    const sentence = trimmed(text, from, paragraph.start + end);
    from = paragraph.start + end;
    return sentence ? cut(text, sentence) : [];
  });
};

/** The paragraph at a place of the text, or the next one. */
export const paragraphAt = (paragraphs: readonly Stretch[], place: number): number => {
  const index = paragraphs.findIndex(({ end }) => end > place);
  return index === -1 ? Math.max(paragraphs.length - 1, 0) : index;
};
