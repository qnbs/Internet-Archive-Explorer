/** A stretch of a text, from `start` up to `end`. */
export interface Stretch {
  start: number;
  end: number;
}

/** What a voice says in one go: a sentence, or a part of a long one. */
export interface Piece extends Stretch {
  /** The sentence began in the piece before. */
  isContinued: boolean;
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

const cut = (text: string, { start, end }: Stretch): Piece[] => {
  const pieces: Piece[] = [];
  let from = start;
  while (end - from > MOST_LETTERS) {
    const part = text.slice(from, from + MOST_LETTERS);
    const comma = Math.max(...[', ', '; ', ': ', '\n'].map((mark) => part.lastIndexOf(mark)));
    const space = part.lastIndexOf(' ');
    const at = [comma, space].find((place) => place > MOST_LETTERS / 3) ?? MOST_LETTERS - 1;
    // A letter such as "𐐀" takes two places, and stays in one piece.
    const next = from + at + (/[\uD800-\uDBFF]/.test(text[from + at]) ? 0 : 1);
    pieces.push({ start: from, end: next, isContinued: from > start });
    from = next;
  }
  return [...pieces, { start: from, end, isContinued: from > start }];
};

/** After "Mr.", "J." and "z. B." the sentence goes on. After "No." only if a number follows. */
const GOES_ON =
  /(?<!\p{L})(?:(?:\p{L}|Mrs?|Ms|Dr|St|Prof|Capt|Rev|Hr|Fr|bzw|vgl|ca)\.\s+|(?:No|Nr)\.\s+(?=\d))/gu;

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
export const sentencesOf = (text: string, paragraph: Stretch, language?: string): Piece[] => {
  const whole = text.slice(paragraph.start, paragraph.end);
  const goesOn = new Set(
    [...whole.matchAll(GOES_ON)].map((short) => short.index + short[0].length),
  );
  const ends = sentenceEnds(whole, language).filter((end) => !goesOn.has(end));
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
