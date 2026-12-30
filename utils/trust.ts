import { type ArchiveItemSummary, MediaType } from '@/types';
import { isItemRestricted } from '@/utils/bookLending';
import { toList } from '@/utils/itemFacts';

/** Who decides what gets into a collection. */
export type Trust = 'institution' | 'curated' | 'open';

const COLLECTIONS: Readonly<Record<Trust, readonly string[]>> = {
  /** Libraries, museums, authorities and archives that look after their own holdings. */
  institution: [
    'prelinger',
    'universal_newsreels',
    'FedFlix',
    'usgovfilms',
    'nasa',
    'nasaimages',
    'nasaaudiocollection',
    'nasa_techdocs',
    'computerchronicles',
    'georgeblood',
    'archiveofcontemporarymusic',
    'metropolitanmuseumofart-gallery',
    'clevelandart',
    'brooklynmuseum',
    'flickrcommons',
    'gutenberg',
    'biodiversity',
    'library_of_congress',
    'iacl',
    'americana',
    'europeanlibraries',
  ],
  /** Volunteers or the Internet Archive choose what belongs here. */
  curated: [
    'silent_films',
    'librivoxaudio',
    'oldtimeradio',
    'radioprograms',
    'etree',
    'GratefulDead',
    'computermagazines',
    'softwarelibrary_msdos_games',
    'internetarcade',
    'consolelivingroom',
  ],
  /** Anybody can put something here, or it is filled from such uploads. */
  open: [
    'community',
    'opensource',
    'opensource_movies',
    'opensource_audio',
    'opensource_image',
    'opensource_media',
    'moviesandfilms',
    'feature_films',
    'short_films',
    'animationandcartoons',
    'Film_Noir',
    'SciFi_Horror',
    'Comedy_Films',
    'vhsvault',
    'classic_tv',
    'television_inbox',
    'folksoundomy',
    'folkscanomy',
    'podcasts',
    'hiphopmixtapes',
    'vaporwave',
    'airchecks',
    'blackie-beats-archive',
  ],
};

const LEVELS = ['institution', 'curated', 'open'] as const;
const TRUSTED = [...COLLECTIONS.institution, ...COLLECTIONS.curated];

/**
 * Single films from open collections that somebody looked at: the work, its rights, whether
 * children may see it, and whether it plays.
 */
export const CHECKED_FILMS: readonly string[] = [
  // Edison, 1910. Written and directed by J. Searle Dawley, who died in 1949.
  'Frankenstein_1910',
];

/** The best that can be said about a list of collections. Nothing if none of them is known. */
export const trustOf = (collections: readonly string[]): Trust | undefined =>
  LEVELS.find((level) => COLLECTIONS[level].some((name) => collections.includes(name)));

/** Whether anybody can put something into this collection. Then it says nothing about a find. */
export const isOpenCollection = (name: string): boolean =>
  /^(?:fav-|opensource)/.test(name) || COLLECTIONS.open.includes(name);

/** Only finds that somebody looks after or has looked at, and those from the given collections. */
export const lookedAfterOr = (collections: readonly string[]): string =>
  `(collection:(${[...new Set([...TRUSTED, ...collections])].join(' OR ')}) OR identifier:(${CHECKED_FILMS.join(' OR ')}))`;

/** The archive itself plays these down, for example because they are only for adults. */
const PLAYED_DOWN = ['deemphasize', 'no-preview'];

/** Names of copies from discs and streams. Archives and museums do not write like this. */
const RELEASE_NAME =
  /(?:^|[^a-z\d])(?:(?:480|720|1080|2160)p|blu[ ._-]{0,2}ray|b[dr]rip|remux|web[ ._-]?(?:dl|rip)|[xh][ ._-]{0,2}26[45]|hevc|dvd[ ._-]?rip|hdtv|yts|yify)(?![a-z\d])/i;

const isReleaseName = ({ identifier, title }: ArchiveItemSummary) =>
  RELEASE_NAME.test(title) || RELEASE_NAME.test(identifier);

/**
 * Films, sound and pictures that nobody can open here. Books can be borrowed and say so. Most
 * games with this mark start all the same, they only cannot be downloaded.
 */
const isOutOfReach = (find: ArchiveItemSummary) =>
  find.mediatype !== MediaType.Texts && isItemRestricted(find);

const isPlayedDown = ({ collection, mediatype }: ArchiveItemSummary) =>
  mediatype !== MediaType.Software && toList(collection).some((name) => PLAYED_DOWN.includes(name));

/** What may stand on a shelf at all. */
export const fitForShelf = <Find extends ArchiveItemSummary>(finds: readonly Find[]): Find[] =>
  finds.filter((find) => !isReleaseName(find) && !isOutOfReach(find) && !isPlayedDown(find));

const levelOf = ({ identifier, collection }: ArchiveItemSummary) =>
  CHECKED_FILMS.includes(identifier) ? 'curated' : trustOf(toList(collection));

/** What the app may suggest on its own. A search finds everything else. */
export const fitToSuggest = <Find extends ArchiveItemSummary>(finds: readonly Find[]): Find[] =>
  fitForShelf(finds).filter((find) => levelOf(find) !== 'open');

/** With so many finds a row is worth looking at. */
const ENOUGH = 6;

/**
 * Finds from collections that somebody looks after. Others only follow them if there are too few,
 * because nobody can say whether those may be shared.
 */
export const preferTrusted = <Find extends ArchiveItemSummary>(finds: readonly Find[]): Find[] => {
  const isTrusted = (find: Find) => levelOf(find) !== undefined;
  const trusted = finds.filter(isTrusted);
  if (trusted.length >= ENOUGH) return trusted;
  return [...trusted, ...finds.filter((find) => !isTrusted(find))];
};

/** Leaves out what nobody can open, so that a shelf is not short of finds. */
export const IN_REACH = 'NOT access-restricted-item:true';

/** Asks the archive to leave out finds that are only in open collections. */
export const LOOKED_AFTER = `NOT (collection:(${COLLECTIONS.open.join(' OR ')}) AND NOT collection:(${TRUSTED.join(' OR ')}) AND NOT identifier:(${CHECKED_FILMS.join(' OR ')}))`;
