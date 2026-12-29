import type React from 'react';
import { markWords } from '@/utils/markWords';

interface MarkedProps {
  text: string;
  query: string;
}

/** A text with the words of the search marked. */
export const Marked: React.FC<MarkedProps> = ({ text, query }) =>
  markWords(text, query).map((part, index) =>
    part.isMatch ? (
      <mark key={index} className="rounded-[3px] bg-label text-label-ink">
        {part.text}
      </mark>
    ) : (
      part.text
    ),
  );

const isEntry = (line: string) => line.startsWith('- ');

/** Neighbouring lines that start with a hyphen belong to one list. */
const toBlocks = (text: string): string[][] => {
  const blocks: string[][] = [];
  for (const line of text.split('\n')) {
    const last = blocks[blocks.length - 1];
    if (isEntry(line) && last && isEntry(last[0])) last.push(line);
    else blocks.push([line]);
  }
  return blocks;
};

/** An answer: one paragraph per line, and lists from lines with a hyphen. */
export const HelpAnswer: React.FC<MarkedProps> = ({ text, query }) =>
  toBlocks(text).map((lines, index) =>
    isEntry(lines[0]) ? (
      <ul key={index} className="list-disc space-y-1 pl-5 marker:text-link">
        {lines.map((line) => (
          <li key={line}>
            <Marked text={line.slice(2)} query={query} />
          </li>
        ))}
      </ul>
    ) : (
      <p key={index}>
        <Marked text={lines[0]} query={query} />
      </p>
    ),
  );
