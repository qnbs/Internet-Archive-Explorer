import type { ArchiveItemSummary } from '@/types';
import { type GameSystem, systemOf } from './games';

/** What a key does. The words for it are in `recRoom.json`. */
export type GameAction =
  | 'coin'
  | 'start'
  | 'select'
  | 'move'
  | 'button1'
  | 'button2'
  | 'button3'
  | 'sinclair'
  | 'cursor';

/** Keys with a name in `recRoom.json`. All others are written as they are. */
export type NamedKey = 'arrows' | 'ctrl' | 'alt' | 'space';

export interface KeyRow {
  action: GameAction;
  keys: readonly string[];
}

export const NAMED_KEYS: ReadonlySet<string> = new Set<NamedKey>([
  'arrows',
  'ctrl',
  'alt',
  'space',
]);

/** The keys MAME uses if nobody changes them: https://docs.mamedev.org/usingmame/defaultkeys.html */
const MOVE_AND_FIRE: readonly KeyRow[] = [
  { action: 'move', keys: ['arrows'] },
  { action: 'button1', keys: ['ctrl'] },
  { action: 'button2', keys: ['alt'] },
  { action: 'button3', keys: ['space'] },
];

/**
 * Only systems whose keys are the same in every game. On the others each game has its own.
 * Spectrum: https://worldofspectrum.org/faq/reference/peripherals.htm (left, right, down, up, fire)
 */
const KEYS: Partial<Record<GameSystem, readonly KeyRow[]>> = {
  arcade: [{ action: 'coin', keys: ['5'] }, { action: 'start', keys: ['1'] }, ...MOVE_AND_FIRE],
  console: [{ action: 'start', keys: ['1'] }, { action: 'select', keys: ['5'] }, ...MOVE_AND_FIRE],
  spectrum: [
    { action: 'sinclair', keys: ['6', '7', '8', '9', '0'] },
    { action: 'cursor', keys: ['5', '8', '6', '7', '0'] },
  ],
};

export interface KeyCard {
  /** Which advice from `recRoom.json` fits. */
  advice: GameSystem | 'unknown';
  rows: readonly KeyRow[];
}

export const keyCardOf = (game: Pick<ArchiveItemSummary, 'identifier' | 'emulator'>): KeyCard => {
  const system = systemOf(game);
  return { advice: system ?? 'unknown', rows: (system && KEYS[system]) ?? [] };
};
