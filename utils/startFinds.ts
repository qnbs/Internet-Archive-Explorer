import type { ArchiveItemSummary } from '@/types';
import { NOTHING_DIFFICULT } from '@/utils/difficultMaterial';
import { buildGameQuery } from '@/utils/games';
import { NEW_FILM_SOURCES, PAINTINGS } from '@/utils/shelves';
import { CHECKED_FILMS, IN_REACH } from '@/utils/trust';

const from = (collections: string, mediatype: string) =>
  `collection:(${collections}) AND mediatype:${mediatype}`;

/**
 * What the start page picks from, one entry for each kind of find. Searching the whole archive
 * brings collections, crawl data, station logos and test uploads to the top, so these are
 * collections that people look after. Feature films are open for uploads, also of films that
 * nobody may share, so only single ones that were checked come from there.
 */
export const START_SOURCES: readonly string[] = [
  `(collection:(${NEW_FILM_SOURCES}) OR identifier:(${CHECKED_FILMS.join(' OR ')})) AND mediatype:movies AND ${IN_REACH}`,
  `${from('librivoxaudio OR oldtimeradio OR georgeblood', 'audio')} AND ${IN_REACH}`,
  from('gutenberg OR iacl OR library_of_congress OR biodiversity', 'texts'),
  buildGameQuery({ system: 'dos' }),
  // Sorted by views, nudes would lead the museums.
  PAINTINGS.query,
];

const FIRST_YEAR = 1996;
const twoDigits = (value: number) => String(value).padStart(2, '0');

/** Finds from the same collections that were added on this day of any year. */
export const addedOnQuery = (today: Date, from: readonly string[] = START_SOURCES): string => {
  const [month, day] = [today.getMonth(), today.getDate()];
  const dates: string[] = [];
  for (let year = today.getFullYear(); year >= FIRST_YEAR; year--) {
    // The archive rejects the whole search for a 29 February that never was.
    if (new Date(year, month, day).getMonth() !== month) continue;
    dates.push(`${year}-${twoDigits(month + 1)}-${twoDigits(day)}`);
  }
  const sources = from.map((source) => `(${source})`).join(' OR ');
  return `(${sources}) AND publicdate:(${dates.join(' OR ')}) AND ${NOTHING_DIFFICULT}`;
};

/** Takes one find of each kind in turn, and no find twice. */
export const mixKinds = (
  items: readonly ArchiveItemSummary[],
  limit: number,
  shown: readonly ArchiveItemSummary[] = [],
): ArchiveItemSummary[] => {
  const seen = new Set(shown.map(({ identifier }) => identifier));
  const kinds = new Map<string, ArchiveItemSummary[]>();
  for (const item of items) {
    if (seen.has(item.identifier)) continue;
    seen.add(item.identifier);
    kinds.set(item.mediatype, [...(kinds.get(item.mediatype) ?? []), item]);
  }
  const rows = [...kinds.values()];
  const longest = Math.max(0, ...rows.map((row) => row.length));
  return Array.from({ length: longest }, (_, turn) => rows.flatMap((row) => row[turn] ?? []))
    .flat()
    .slice(0, limit);
};
