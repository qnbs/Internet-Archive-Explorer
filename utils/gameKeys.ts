import type { ArchiveItemSummary } from '@/types';
import { type GameSystem, systemOf } from './games';

/** What a key does. The words for it are in `gameCard.json`. */
export type GameAction =
  | 'coin'
  | 'start'
  | 'select'
  | 'move'
  | 'button1'
  | 'button2'
  | 'button3'
  | 'button4'
  | 'numbers'
  | 'options'
  | 'pause'
  | 'sinclair'
  | 'cursor';

/** Keys with a name in `gameCard.json`. All others are written as they are. */
export type NamedKey = 'arrows' | 'ctrl' | 'alt' | 'space' | 'shift' | 'numpad';

export interface KeyRow {
  action: GameAction;
  keys: readonly string[];
}

export const NAMED_KEYS: ReadonlySet<string> = new Set<NamedKey>([
  'arrows',
  'ctrl',
  'alt',
  'space',
  'shift',
  'numpad',
]);

const row = (action: GameAction, ...keys: string[]): KeyRow => ({ action, keys });

/** The keys MAME uses if nobody changes them: https://docs.mamedev.org/usingmame/defaultkeys.html */
const BUTTONS: readonly KeyRow[] = [
  row('button1', 'ctrl'),
  row('button2', 'alt'),
  row('button3', 'space'),
  row('button4', 'shift'),
];
const moveAndFire = (buttons: number): KeyRow[] => [
  row('move', 'arrows'),
  ...BUTTONS.slice(0, buttons),
];

const START = row('start', '1');
const SELECT = row('select', '5');

/**
 * Only systems whose keys are the same in every game. On the others each game has its own.
 * Spectrum: https://worldofspectrum.org/faq/reference/peripherals.htm (left, right, down, up, fire)
 */
const SYSTEM_KEYS: Partial<Record<GameSystem, readonly KeyRow[]>> = {
  arcade: [row('coin', '5'), START, ...moveAndFire(3)],
  spectrum: [row('sinclair', '6', '7', '8', '9', '0'), row('cursor', '5', '8', '6', '7', '0')],
};

const GAME_BOY = [START, SELECT, ...moveAndFire(2)];
const MEGA_DRIVE = [START, ...moveAndFire(3)];
const MASTER_SYSTEM = [...moveAndFire(2), row('pause', '1')];
const INTELLIVISION = [row('numbers', 'numpad'), ...moveAndFire(3)];

/**
 * Each console has its own: `1` is start on most, "select" on the Atari 2600, and pause on the
 * Master System. Looked up in the source of MAME for every one of them, 30 December 2026.
 */
const CONSOLE_KEYS: Readonly<Record<string, readonly KeyRow[]>> = {
  a2600: [row('start', '2'), row('select', '1'), ...moveAndFire(1)],
  a5200: [START, row('numbers', 'numpad'), ...moveAndFire(2)],
  a7800: [row('start', 'U'), row('select', 'I'), ...moveAndFire(2), row('pause', 'O')],
  coleco: [row('numbers', 'numpad'), ...moveAndFire(2)],
  gameboy: GAME_BOY,
  gamegear: [START, ...moveAndFire(2)],
  gba: [START, SELECT, ...moveAndFire(4)],
  gbcolor: GAME_BOY,
  genesis: MEGA_DRIVE,
  intv2: INTELLIVISION,
  intvsrs: INTELLIVISION,
  lynx: [row('options', '1', '2'), ...moveAndFire(2), row('pause', '3')],
  megadriv: MEGA_DRIVE,
  nes: [START, SELECT, ...moveAndFire(2)],
  odyssey2: [row('numbers', '0', '…', '9'), ...moveAndFire(1)],
  psx: [START, SELECT, ...moveAndFire(4)],
  sms: MASTER_SYSTEM,
  smsj: MASTER_SYSTEM,
  snes: [START, SELECT, ...moveAndFire(4)],
  tg16: [START, SELECT, ...moveAndFire(2)],
  vectrex: moveAndFire(4),
};

/** Their controllers have more buttons than the card lists. */
const HAS_MORE_BUTTONS: ReadonlySet<string> = new Set(['psx', 'snes']);

export interface KeyCard {
  /** Which advice from `gameCard.json` fits. */
  advice: GameSystem | 'manyButtons' | 'unknown';
  rows: readonly KeyRow[];
}

export const keyCardOf = (game: Pick<ArchiveItemSummary, 'identifier' | 'emulator'>): KeyCard => {
  const system = systemOf(game);
  if (!system) return { advice: 'unknown', rows: [] };
  if (system !== 'console') return { advice: system, rows: SYSTEM_KEYS[system] ?? [] };
  const machine = game.emulator ?? '';
  return {
    advice: HAS_MORE_BUTTONS.has(machine) ? 'manyButtons' : 'console',
    rows: CONSOLE_KEYS[machine] ?? [],
  };
};
