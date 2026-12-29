import type { ArchiveItemSummary } from '@/types';
import { languageClause } from '@/utils/itemLanguages';
import { IN_REACH } from '@/utils/trust';

export interface ShelfSource {
  /** Part of the translation key. */
  key: string;
  query: string;
  /** The collection of the archive behind "Show all". Its spelling matters, also upper case. */
  collection?: string;
  /** Optional Archive.org language facet preserved when clicking "Show all". */
  language?: string;
  sorts?: string[];
  /** Leaves out finds from open collections, whatever the archive answers. */
  isTrustedOnly?: boolean;
}

const shelf = (key: string, collection: string, kind: string, extra = ''): ShelfSource => ({
  key,
  collection,
  query: `collection:${collection} AND ${kind}${extra}`,
});

const FILMS = `mediatype:movies AND ${IN_REACH}`;
/** Collections that somebody looks after. What is new in open ones was chosen by nobody. */
export const NEW_FILM_SOURCES =
  'prelinger OR silent_films OR universal_newsreels OR FedFlix OR usgovfilms';
export const FILM_NOIR = shelf('film_noir', 'Film_Noir', FILMS);
// Educational films and trailers without a genre stay out of the two rows with a genre.
export const FILM_SHELVES: readonly ShelfSource[] = [
  {
    key: 'newly_added',
    // Home movies arrive in hundreds, and are called "Home Movie: 003321".
    query: `collection:(${NEW_FILM_SOURCES}) AND NOT collection:prelingerhomemovies AND ${FILMS}`,
    sorts: ['-publicdate'],
    isTrustedOnly: true,
  },
  FILM_NOIR,
  shelf('sci_fi', 'SciFi_Horror', FILMS, ' AND subject:(sci-fi OR "science fiction" OR horror)'),
  shelf('comedy', 'Comedy_Films', FILMS, ' AND subject:comedy'),
  shelf('silent_films', 'silent_films', FILMS),
  shelf('animation', 'animationandcartoons', FILMS),
  shelf('prelinger', 'prelinger', FILMS),
];

const SOUND = `mediatype:audio AND ${IN_REACH}`;
// Live recordings have a media type of their own.
const CONCERTS = `mediatype:etree AND ${IN_REACH}`;
export const AUDIOBOOKS = shelf('librivox', 'librivoxaudio', SOUND);
export const AUDIO_SHELVES: readonly ShelfSource[] = [
  shelf('concerts', 'etree', CONCERTS),
  AUDIOBOOKS,
  shelf('otr', 'oldtimeradio', SOUND),
  shelf('78rpm', 'georgeblood', SOUND),
  shelf('grateful_dead', 'GratefulDead', CONCERTS),
  shelf('podcasts', 'podcasts', SOUND),
  shelf('archiveOfContemporaryMusic', 'archiveofcontemporarymusic', SOUND),
  shelf('hipHopMixtapes', 'hiphopmixtapes', SOUND),
  shelf('vaporwave', 'vaporwave', SOUND),
  shelf('radioWithASR', 'radioprograms', SOUND),
  shelf('airchecks', 'airchecks', SOUND),
  // Empty at the archive since at least December 2026. Shows up again as soon as it is filled.
  shelf('blackieBeats', 'blackie-beats-archive', SOUND),
];

const PICTURES = `mediatype:image AND ${IN_REACH}`;
export const MET_MUSEUM = shelf(
  'met',
  'metropolitanmuseumofart-gallery',
  PICTURES,
  // Sorted by views, nudes would fill the entrance of the area. "Show all" leaves out nothing.
  ' AND -title:(nude OR nudes OR erotic OR hermaphrodite)',
);
/**
 * The picture of the day greets everybody. The archive has no key words for nudity, so this
 * chooses by what the painting shows instead of leaving things out.
 */
export const PAINTINGS = shelf(
  'met',
  'metropolitanmuseumofart-gallery',
  PICTURES,
  ' AND subject:Paintings AND title:(landscape OR river OR garden OR sea OR moon OR harbor OR winter OR snow OR birds OR ships OR flowers OR sunflowers OR village OR bridge OR wheat) AND -title:bacchante',
);
export const IMAGE_SHELVES: readonly ShelfSource[] = [
  MET_MUSEUM,
  // Without a year there are mostly logos and page banners.
  shelf('nasa', 'nasa', PICTURES, ' AND year:*'),
  shelf('brooklyn', 'brooklynmuseum', PICTURES, ' AND -title:(nude OR nudes)'),
  shelf('flickr', 'flickrcommons', PICTURES),
];

const BOOKS = 'mediatype:texts';
export const GUTENBERG = shelf('gutenberg', 'gutenberg', BOOKS);
export const BOOK_SHELVES: readonly ShelfSource[] = [
  GUTENBERG,
  shelf('biodiversity', 'biodiversity', BOOKS),
  shelf('libraryOfCongress', 'library_of_congress', BOOKS),
  shelf('iacl', 'iacl', BOOKS),
  {
    ...shelf('germanDiscoveries', 'europeanlibraries', BOOKS, ' AND ' + languageClause('German')),
    language: 'German',
  },
];

const DAY_IN_MS = 24 * 60 * 60 * 1000;

/** A number that looks random, but is always the same for the same text (FNV-1a). */
const numberFor = (text: string): number => {
  let hash = 0x811c9dc5;
  for (const sign of text) hash = Math.imul(hash ^ (sign.codePointAt(0) ?? 0), 0x01000193);
  return hash >>> 0;
};

/**
 * Another find each day, the same one all day long. Each find draws a number for the day and the
 * lowest one wins, so the order in which the archive answers does not matter.
 */
export const findOfTheDay = (items: ArchiveItemSummary[]): ArchiveItemSummary | undefined => {
  const day = Math.floor(Date.now() / DAY_IN_MS);
  const draw = ({ identifier }: ArchiveItemSummary) => numberFor(`${day} ${identifier}`);
  return items.reduce<ArchiveItemSummary | undefined>(
    (best, item) => (best && draw(best) <= draw(item) ? best : item),
    undefined,
  );
};
