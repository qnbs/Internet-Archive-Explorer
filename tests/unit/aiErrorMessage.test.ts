import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { AiError, type AiErrorCode } from '@/services/ai/errors';
import { formatAiError } from '@/utils/aiErrorMessage';

const CODES: AiErrorCode[] = [
  'DISABLED',
  'CANCELLED',
  'NO_API_KEY',
  'INVALID_KEY',
  'NO_ACCESS',
  'MODEL_NOT_FOUND',
  'RATE_LIMIT',
  'QUOTA',
  'NETWORK',
  'TIMEOUT',
  'UNAVAILABLE',
  'BLOCKED',
  'TRUNCATED',
  'EMPTY',
  'INVALID_FORMAT',
  'UNKNOWN',
];

const textOf = (language: string) => (key: string) => {
  const [file, path] = key.split(':');
  const texts = JSON.parse(readFileSync(`locales/${language}/${file}.json`, 'utf8'));
  return path.split('.').reduce((node, part) => node?.[part], texts) as string;
};

it.each(['en', 'de'])('has its own text for every failure in "%s"', (language) => {
  const texts = CODES.map((code) => formatAiError(new AiError(code), textOf(language)));
  expect(texts.every((text) => typeof text === 'string' && text.length > 10)).toBe(true);
  expect(new Set(texts).size).toBe(CODES.length);
});

it('never shows the raw text of an unknown error', () => {
  expect(formatAiError(new Error('secret detail'), textOf('en'))).not.toContain('secret');
});
