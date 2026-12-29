import { fold } from '@/utils/sourceGuide';

export interface TextPart {
  text: string;
  isMatch: boolean;
}

/** Which characters of the text belong to one of the words, whatever their accents and capitals. */
const findMatches = (characters: string[], words: string[]): boolean[] => {
  const marks = characters.map(() => false);
  // One character can turn into several, so each piece remembers where it came from.
  const pieces = characters.flatMap((character, index) =>
    [...(/\s/.test(character) ? ' ' : fold(character))].map((letter) => ({ letter, index })),
  );
  const folded = pieces.map(({ letter }) => letter).join('');
  for (const word of words) {
    let start = folded.indexOf(word);
    while (start >= 0) {
      for (const { index } of pieces.slice(start, start + word.length)) marks[index] = true;
      start = folded.indexOf(word, start + word.length);
    }
  }
  return marks;
};

/** Splits a text at the words someone searched for, so that they can be marked. */
export const markWords = (text: string, query: string): TextPart[] => {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [{ text, isMatch: false }];
  const characters = [...text];
  const marks = findMatches(characters, words);
  const parts: TextPart[] = [];
  characters.forEach((character, index) => {
    const last = parts[parts.length - 1];
    if (last?.isMatch === marks[index]) last.text += character;
    else parts.push({ text: character, isMatch: marks[index] });
  });
  return parts;
};
