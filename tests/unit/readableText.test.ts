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
    '',
  ];
  for (const text of kept) expect(joinBrokenLines(text)).toBe(text);
});
