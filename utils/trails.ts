import type { ArchiveItemSummary } from '@/types';
import { mixKinds } from '@/utils/startFinds';

/** A theme that leads through several holdings: one stop for each kind of find. */
export interface Trail {
  /** Part of the translation keys. */
  key: string;
  stops: readonly string[];
  /** Plain words to go on searching with. */
  words: string;
}

const from = (mediatype: string, collections: string, rest: string) =>
  `mediatype:${mediatype} AND collection:(${collections}) AND ${rest}`;

const ART = 'metropolitanmuseumofart-gallery OR clevelandart OR brooklynmuseum OR flickrcommons';
const OLD_BOOKS = 'americana OR library_of_congress OR gutenberg';
const SILENT_ERA = 'year:[1900 TO 1929]';

/**
 * One for each day, in this order. Every stop was looked up at archive.org on 29 December 2026 and
 * had at least seven finds. They are collections that people look after, because the whole archive
 * brings test uploads and fan art to the top.
 */
export const TRAILS: readonly Trail[] = [
  {
    key: 'moon',
    stops: [
      from(
        'movies',
        'prelinger OR nasa OR universal_newsreels',
        'title:(moon OR apollo) AND NOT title:"new moon"',
      ),
      from('audio', 'nasaaudiocollection', 'title:apollo'),
      from('image', 'nasa OR nasaimages', 'title:(apollo OR moon)'),
      from('texts', 'nasa_techdocs OR gutenberg OR nasa', 'title:(moon OR lunar)'),
    ],
    words: 'apollo moon',
  },
  {
    key: 'frankenstein',
    stops: [
      `mediatype:movies AND title:frankenstein AND ${SILENT_ERA}`,
      from('audio', 'librivoxaudio', 'title:frankenstein'),
      'mediatype:texts AND title:frankenstein AND creator:shelley',
    ],
    words: 'frankenstein',
  },
  {
    key: 'railway',
    stops: [
      from('movies', 'prelinger', 'title:(railroad OR train OR trains)'),
      from('audio', 'georgeblood', 'title:(train OR railroad)'),
      from('image', ART, 'title:(railway OR locomotive OR railroad) AND NOT title:wreck'),
      from('texts', OLD_BOOKS, 'title:locomotive'),
    ],
    words: 'railway',
  },
  {
    key: 'kitchen',
    stops: [
      from('movies', 'prelinger', 'title:(kitchen OR cooking OR recipe OR eat OR dinner)'),
      from('audio', 'georgeblood', 'title:(coffee OR banana OR "apple pie" OR kitchen)'),
      from('texts', OLD_BOOKS, 'title:("cook book" OR cookbook OR cookery)'),
      from('image', ART, 'title:(kitchen OR "still life")'),
    ],
    words: 'cookery',
  },
  {
    key: 'mars',
    stops: [
      `mediatype:movies AND title:mars AND (${SILENT_ERA} OR collection:nasa)`,
      from('audio', 'librivoxaudio', 'title:mars'),
      'mediatype:texts AND title:mars AND creator:(lowell OR burroughs OR wells)',
      from('image', 'nasa', 'title:(mars OR martian)'),
    ],
    words: 'mars',
  },
  {
    key: 'alice',
    stops: [
      `mediatype:movies AND title:"alice in wonderland" AND ${SILENT_ERA}`,
      from('audio', 'librivoxaudio', 'title:"alice\'s adventures"'),
      'mediatype:texts AND title:"alice\'s adventures in wonderland" AND creator:carroll',
    ],
    words: 'alice in wonderland',
  },
  {
    key: 'circus',
    stops: [
      from('movies', 'prelinger OR silent_films OR short_films', 'title:circus'),
      from('audio', 'georgeblood OR oldtimeradio', 'title:circus'),
      from('image', ART, 'title:circus AND NOT title:wreck'),
      from('texts', OLD_BOOKS, 'title:circus'),
    ],
    words: 'circus',
  },
  {
    key: 'computer',
    stops: [
      from('movies', 'computerchronicles', 'title:*'),
      from('texts', 'computermagazines', 'title:*'),
      from('software', 'softwarelibrary_msdos_games', 'title:*'),
    ],
    words: 'home computer',
  },
  {
    key: 'garden',
    stops: [
      from(
        'movies',
        'prelinger',
        'title:(garden OR gardening OR flowers) AND NOT title:"distant drummer"',
      ),
      from('audio', 'librivoxaudio', 'title:garden'),
      from('image', ART, 'title:(garden OR flowers)'),
      from('texts', 'biodiversity', 'title:garden'),
    ],
    words: 'garden',
  },
  {
    key: 'holmes',
    stops: [
      from('movies', 'feature_films', 'title:"sherlock holmes"'),
      from('audio', 'oldtimeradio OR librivoxaudio', 'title:"sherlock holmes"'),
      'mediatype:texts AND title:"sherlock holmes" AND creator:doyle',
    ],
    words: 'sherlock holmes',
  },
  {
    key: 'sea',
    stops: [
      from('movies', 'prelinger', 'title:(sea OR ocean OR whale)'),
      from('audio', 'librivoxaudio', 'title:(sea OR whale OR ship)'),
      from('image', ART, 'title:(ship OR ships OR harbor)'),
      from('texts', OLD_BOOKS, 'title:(whaling OR "moby dick")'),
    ],
    words: 'sea voyage',
  },
  {
    key: 'night',
    stops: [
      `mediatype:movies AND title:(nosferatu OR caligari OR haxan) AND ${SILENT_ERA}`,
      from('audio', 'librivoxaudio OR oldtimeradio', 'title:(ghost OR haunted)'),
      from('image', ART, 'title:(ghost OR witch OR witches) AND NOT title:(naked OR nude)'),
      from('texts', OLD_BOOKS, 'title:"ghost stories"'),
    ],
    words: 'ghost stories',
  },
  {
    key: 'flight',
    stops: [
      from(
        'movies',
        'prelinger OR universal_newsreels',
        'title:(airplane OR flying OR aviation) AND NOT title:crash',
      ),
      from('audio', 'georgeblood', 'title:(airplane OR aeroplane OR flying)'),
      from('image', ART, 'title:(airplane OR balloon OR aeroplane)'),
      from('texts', OLD_BOOKS, 'title:(aeroplane OR aviation)'),
    ],
    words: 'aeroplane',
  },
  {
    key: 'japan',
    stops: [
      from('audio', 'librivoxaudio', 'title:(japan OR japanese)'),
      'mediatype:image AND creator:(hokusai OR hiroshige)',
      'mediatype:texts AND title:japanese AND subject:(folklore OR "fairy tales")',
    ],
    words: 'japanese fairy tales',
  },
];

const DAY_IN_MS = 24 * 60 * 60 * 1000;

/** The same trail all day long, for everybody. Each one comes up before any comes up again. */
export const trailOfTheDay = (today: Date): Trail => {
  // Counts calendar days, so that the clock change in spring and autumn makes no difference.
  const day = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / DAY_IN_MS;
  return TRAILS[day % TRAILS.length];
};

const toWork = ({ title }: ArchiveItemSummary) =>
  title
    .toLowerCase()
    .replace(/\(.*|\[.*|[:;,].*/, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim() || title;

/** One find of each stop in turn. The archive holds many copies of famous works; one is enough. */
export const mixStops = (
  stops: readonly (readonly ArchiveItemSummary[])[],
  limit: number,
): ArchiveItemSummary[] => {
  const single = stops.map((finds) => {
    const works = new Set<string>();
    return finds.filter((find) => !works.has(toWork(find)) && works.add(toWork(find)));
  });
  return mixKinds(single.flat(), limit);
};
