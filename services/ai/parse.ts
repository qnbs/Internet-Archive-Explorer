import type { z } from 'zod';
import { AiError } from './errors';

const tryParse = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/** A finished block, a block that was cut off, or thoughts of which only the closing tag arrived. */
const LEADING_REASONING =
  /^\s*(?:<think(?:ing)?>[\s\S]*?(?:<\/think(?:ing)?>|$)|(?:(?!<think)[\s\S])*?<\/think(?:ing)?>)/i;

/**
 * Removes the reasoning some models write in front of their answer. Tags further on
 * belong to the answer, and so does every tag in an answer that is JSON as a whole.
 */
export const stripReasoning = (text: string): string => {
  if (tryParse(text) !== undefined) return text.trim();
  const rest = text.replace(LEADING_REASONING, '');
  return rest === text ? text.trim() : stripReasoning(rest);
};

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
