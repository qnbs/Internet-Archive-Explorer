import type { ArchiveItemSummary } from '@/types';

export type GameSystem =
  | 'dos'
  | 'arcade'
  | 'console'
  | 'apple'
  | 'c64'
  | 'spectrum'
  | 'windows'
  | 'classic';

/** The shelves of the archive that hold games for each system. */
const COLLECTIONS: Readonly<Record<GameSystem, readonly string[]>> = {
  dos: ['softwarelibrary_msdos_games'],
  arcade: ['internetarcade'],
  console: ['consolelivingroom'],
  apple: ['softwarelibrary_apple_games', 'softwarelibrary_apple2gs_games'],
  c64: ['softwarelibrary_c64_games'],
  spectrum: ['zx_spectrum_library_games'],
  windows: ['softwarelibrary_win3_games'],
  classic: ['classicpcgames'],
};

export const GAME_SYSTEMS = Object.keys(COLLECTIONS) as GameSystem[];

export const GAME_DECADES = [1970, 1980, 1990, 2000] as const;

export interface GameFilters {
  text: string;
  system: GameSystem | null;
  /** The first year, for example 1980. */
  decade: number | null;
}

/** What people type is not a query: signs with a meaning for the archive are left out. */
const titleQuery = (text: string): string | null => {
  // Lower case, because the archive reads OR and NOT as commands.
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu);
  return words && `title:(${words.join(' ')}*)`;
};

/**
 * Only what starts in the browser. The shelves also hold folders, and programs for which the
 * archive has no emulator.
 */
export const buildGameQuery = ({ text, system, decade }: Partial<GameFilters>): string => {
  const systems = system ? [system] : GAME_SYSTEMS;
  const collections = systems.flatMap((name) => COLLECTIONS[name]);
  return [
    `collection:(${collections.join(' OR ')})`,
    'mediatype:software',
    'emulator:*',
    text && titleQuery(text),
    decade && `year:[${decade} TO ${decade + 9}]`,
  ]
    .filter(Boolean)
    .join(' AND ');
};

/** The emulators that stand for a home computer. */
const COMPUTERS: readonly [RegExp, GameSystem][] = [
  [/^dosbox/, 'dos'],
  [/^apple/, 'apple'],
  [/^vice/, 'c64'],
  [/^spec/, 'spectrum'],
];

/** The archive names the machine by the short name of its emulator. */
const CONSOLES: ReadonlyMap<string, string> = new Map([
  ['a2600', 'Atari 2600'],
  ['a5200', 'Atari 5200'],
  ['a7800', 'Atari 7800'],
  ['coleco', 'ColecoVision'],
  ['gameboy', 'Game Boy'],
  ['gamegear', 'Sega Game Gear'],
  ['gba', 'Game Boy Advance'],
  ['gbcolor', 'Game Boy Color'],
  ['genesis', 'Sega Genesis'],
  ['intv2', 'Intellivision'],
  ['intvsrs', 'Intellivision'],
  ['lynx', 'Atari Lynx'],
  ['megadriv', 'Sega Mega Drive'],
  ['nes', 'Nintendo (NES)'],
  ['odyssey2', 'Magnavox Odyssey 2'],
  ['psx', 'PlayStation'],
  ['sms', 'Sega Master System'],
  ['smsj', 'Sega Master System'],
  ['snes', 'Super Nintendo'],
  ['tg16', 'TurboGrafx-16'],
  ['vectrex', 'Vectrex'],
]);

type Game = Pick<ArchiveItemSummary, 'identifier' | 'emulator'>;

/** `undefined` if the archive does not say it clearly. */
export const systemOf = ({ identifier, emulator = '' }: Game): GameSystem | undefined => {
  if (identifier.startsWith('win3_')) return 'windows';
  if (identifier.startsWith('arcade_')) return 'arcade';
  if (CONSOLES.has(emulator)) return 'console';
  return COMPUTERS.find(([pattern]) => pattern.test(emulator))?.[1];
};

export const consoleName = ({ emulator = '' }: Game): string | undefined => CONSOLES.get(emulator);

/** Home computers were made for the keyboard. For arcade machines and consoles nobody checked it. */
export const isMadeForKeyboard = (game: Game): boolean => {
  const system = systemOf(game);
  return !!system && system !== 'arcade' && system !== 'console';
};

/** "Apple IIgs: Pirates! (1988)(Microprose)" is a file name. People look for "Pirates!". */
export const gameTitle = (title: string): string => {
  const plain = title
    .replace(/^(MS-DOS|Apple II\w*|ZX Spectrum|C64|Arcade|Atari \d+|Sega [\w ]+): /i, '')
    .replace(/(\s*[([][^)\]]*[)\]])+\s*$/, '')
    .replace(/^(.+), (The|A|An|Der|Die|Das|Le|La|Les)$/, '$2 $1')
    .trim();
  return plain || title;
};

export const gameYear = ({ title, year }: Pick<ArchiveItemSummary, 'title' | 'year'>) =>
  year ?? /\((19[5-9]\d|20[0-2]\d)\)/.exec(title)?.[1];

export interface PictureSize {
  width: number;
  height: number;
}

/**
 * These machines draw a picture of a fixed size at the left edge of the archive's page.
 * Measured in December 2026. MAME machines are missing here, because their size is not known.
 */
const PICTURE_SIZES: Partial<Record<GameSystem, PictureSize>> = {
  dos: { width: 640, height: 480 },
  c64: { width: 768, height: 544 },
};

export const pictureSizeOf = (game: Game): PictureSize | undefined => {
  const system = systemOf(game);
  return system && PICTURE_SIZES[system];
};

/** Asks for certain games. One that the archive has taken away is just missing in the answer. */
export const gamesByIdentifier = (identifiers: readonly string[]): string =>
  `identifier:(${identifiers.map((id) => `"${id}"`).join(' OR ')}) AND mediatype:software AND emulator:*`;
