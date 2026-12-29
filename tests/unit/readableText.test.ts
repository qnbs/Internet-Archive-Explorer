import { expect, it } from 'vitest';
import { joinBrokenLines } from '@/utils/readableText';

it('joins lines that only end because the page did', () => {
  expect(
    joinBrokenLines(
      'Mr. Phileas Fogg lived, in 1872, at No. 7, Saville\r\nRow, Burlington Gardens, the house in which Sheridan was well-\r\nknown.\r\n\r\nCHAPTER II\r\nIn which',
    ),
  ).toBe(
    'Mr. Phileas Fogg lived, in 1872, at No. 7, Saville Row, Burlington Gardens, the house in which Sheridan was wellknown.\n\nCHAPTER II\nIn which',
  );
});

it('leaves verses, lists and tables alone', () => {
  const kept = [
    'Tyger Tyger, burning bright,\nIn the forests of the night;',
    'The things that a traveller has to carry all the time are:\n- a coat\n  and a hat',
    'Paris to London and back again by train and by ferry boat | 20\n| next row',
    'Paris to London and back again by train and by ferry boat | 20\nLondon | 30',
    'The things that a traveller has to carry all the time are:\n1. a coat\n12) a hat',
    '',
  ];
  for (const text of kept) expect(joinBrokenLines(text)).toBe(text);
});

it('keeps the hyphen between two nouns', () => {
  expect(
    joinBrokenLines(
      'Er wartete lange am Ufer auf das Schiff der Donau-\nDampfschiff-Gesellschaft.',
    ),
  ).toBe('Er wartete lange am Ufer auf das Schiff der Donau-Dampfschiff-Gesellschaft.');
});

it('is done with a whole book at once', () => {
  const line = 'Mr. Phileas Fogg lived, in 1872, at No. 7, Saville Row, Burlington Gardens';
  const started = performance.now();
  const joined = joinBrokenLines(Array(20_000).fill(line).join('\n'));
  expect(performance.now() - started).toBeLessThan(1000);
  expect(joined).not.toContain('\n');
});
