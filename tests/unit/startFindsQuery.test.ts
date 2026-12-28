import { describe, expect, it } from 'vitest';
import type { ArchiveItemSummary } from '@/types';
import { addedOnQuery, mixKinds, START_SOURCES } from '@/utils/startFinds';

const datesOf = (query: string): string[] => query.match(/\d{4}-\d{2}-\d{2}/g) ?? [];

describe('finds of this day', () => {
  it('asks for the day in every year, only in the chosen collections', () => {
    const query = addedOnQuery(new Date(2026, 11, 28));
    expect(datesOf(query)[0]).toBe('2026-12-28');
    expect(datesOf(query).slice(-1)).toEqual(['1996-12-28']);
    expect(START_SOURCES.every((source) => query.includes(source))).toBe(true);
  });

  it('asks on 29 February only for years that have one', () => {
    const dates = datesOf(addedOnQuery(new Date(2028, 1, 29)));
    expect(dates).toEqual(
      [28, 24, 20, 16, 12, 8, 4, 0].map((y) => `${2000 + y}-02-29`).concat('1996-02-29'),
    );
  });
});

describe('mixing the kinds', () => {
  const find = (identifier: string, mediatype: string) =>
    ({ identifier, mediatype, title: identifier }) as ArchiveItemSummary;
  const items = [
    find('film 1', 'movies'),
    find('film 2', 'movies'),
    find('film 1', 'movies'),
    find('book 1', 'texts'),
  ];
  const names = (finds: ArchiveItemSummary[]) => finds.map(({ identifier }) => identifier);

  it('takes turns and leaves out repeated finds', () => {
    expect(names(mixKinds(items, 10))).toEqual(['film 1', 'book 1', 'film 2']);
    expect(names(mixKinds(items, 2))).toEqual(['film 1', 'book 1']);
  });

  it('leaves out what another row shows, and copes with nothing', () => {
    expect(names(mixKinds(items, 10, [items[0]]))).toEqual(['film 2', 'book 1']);
    expect(mixKinds([], 10)).toEqual([]);
  });
});
