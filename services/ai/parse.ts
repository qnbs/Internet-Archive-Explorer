import type { z } from 'zod';
import { AiError } from './errors';

/**
 * Removes the reasoning some models write into their answer. A block that never
 * ends means that the answer was cut off while the model was still thinking.
 */
export const stripReasoning = (text: string): string =>
  text
    .replace(/<think(?:ing)?>[\s\S]*?<\/think(?:ing)?>/gi, '')
    // Some models send only the closing tag.
    .replace(/^[\s\S]*<\/think(?:ing)?>/i, '')
    .replace(/<think(?:ing)?>[\s\S]*$/i, '')
    .trim();

const CLOSING: Readonly<Record<string, string>> = { '{': '}', '[': ']' };

/** The end of the JSON value that starts at `start`, or -1. Brackets inside strings do not count. */
const findEnd = (text: string, start: number): number => {
  const token = /"(?:[^"\\]|\\.)*"|[{}[\]]/g;
  token.lastIndex = start;
  const open: string[] = [];
  for (let match = token.exec(text); match; match = token.exec(text)) {
    const [part] = match;
    if (part in CLOSING) open.push(CLOSING[part]);
    else if (part === open[open.length - 1]) open.pop();
    if (open.length === 0) return token.lastIndex;
  }
  return -1;
};

const tryParse = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/** Every JSON object or list in the text, in order. Handles code fences and text around it. */
export const findJsonValues = (text: string): unknown[] => {
  const values: unknown[] = [];
  let position = 0;
  while (position < text.length) {
    const offset = text.slice(position).search(/[{[]/);
    if (offset === -1) break;
    const start = position + offset;
    const end = findEnd(text, start);
    const value = end === -1 ? undefined : tryParse(text.slice(start, end));
    if (value !== undefined) values.push(value);
    position = value === undefined ? start + 1 : end;
  }
  return values;
};

/** The first JSON value in the text that has the expected form. */
export const parseJsonAnswer = <T>(text: string, schema: z.ZodType<T>): T => {
  for (const value of findJsonValues(text)) {
    const result = schema.safeParse(value);
    if (result.success) return result.data;
  }
  throw new AiError('INVALID_FORMAT');
};
