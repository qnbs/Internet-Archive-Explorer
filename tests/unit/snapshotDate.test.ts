import { describe, expect, it } from 'vitest';
import { choicesWithin, formatChoice, formatPart, middleOf } from '@/utils/snapshotDate';

const FIRST = '20020120142510';
const LAST = '20040312000000';

describe('dates of saved copies', () => {
  it('asks for the middle of the chosen time', () => {
    expect(['', '2003', '200302', '20030214'].map(middleOf)).toEqual([
      '',
      '20030702',
      '20030216',
      '2003021412',
    ]);
  });

  it('offers only what lies between the first and the last copy', () => {
    expect(choicesWithin('', FIRST, LAST)).toEqual(['2002', '2003', '2004']);
    expect(choicesWithin('2003', FIRST, LAST)).toHaveLength(12);
    expect(choicesWithin('2004', FIRST, LAST)).toEqual(['200401', '200402', '200403']);
    expect(choicesWithin('200201', FIRST, LAST)[0]).toBe('20020120');
    expect(choicesWithin('200402', FIRST, LAST)).toHaveLength(29);
    expect(choicesWithin('200403', FIRST, LAST).slice(-1)).toEqual(['20040312']);
  });

  it('names a time in the language of the app, without shifting it', () => {
    expect(formatChoice('2003', 'de')).toBe('2003');
    expect(formatChoice('200303', 'de')).toBe('März 2003');
    expect(formatChoice('20030101', 'en')).toBe('January 1, 2003');
    expect(['2003', '200305', '20030507'].map((part) => formatPart(part, 'en'))).toEqual([
      '2003',
      'May',
      '7',
    ]);
  });
});
