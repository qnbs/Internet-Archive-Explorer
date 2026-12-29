import { fold } from '@/utils/sourceGuide';

export interface PaletteCommand {
  id: string;
  group: 'areas' | 'actions' | 'settings';
  icon: React.ReactNode;
  label: string;
  hint: string;
  /** Other words that people may type for it. */
  words: string;
  run: () => void;
}

const NAME = 5;
const START_OF_NAME = 4;
const WORD_IN_NAME = 3;
const OTHER_WORD = 2;
const ANYWHERE = 1;

const hasWord = (text: string, start: string) =>
  text.split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(start));

/** How well a command fits: its name counts more than its other words and its explanation. */
const rank = ({ label, hint, words }: PaletteCommand, typed: string): number => {
  const name = fold(label);
  if (name === typed) return NAME;
  if (name.startsWith(typed)) return START_OF_NAME;
  if (hasWord(name, typed)) return WORD_IN_NAME;
  const others = fold(words);
  if (hasWord(others, typed)) return OTHER_WORD;
  const everything = `${name} ${others} ${fold(hint)}`;
  return typed.split(/\s+/).every((part) => everything.includes(part)) ? ANYWHERE : 0;
};

/** The best match first. Equal ones keep the order of the menu. */
export const findCommands = (
  commands: readonly PaletteCommand[],
  query: string,
): PaletteCommand[] => {
  const typed = fold(query.trim());
  return commands
    .map((command) => ({ command, score: rank(command, typed) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ command }) => command);
};
