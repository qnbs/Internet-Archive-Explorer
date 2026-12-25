import { atom } from 'jotai';
import type { ArchiveItemSummary } from '@/types';
import type { GameFilters } from '@/utils/games';
import { safeAtomWithStorage } from './safeStorage';

export const NO_GAME_FILTERS: GameFilters = { text: '', system: null, decade: null };

export const gameFiltersAtom = atom<GameFilters>(NO_GAME_FILTERS);

export const gameSearchTextAtom = atom(
  (get) => get(gameFiltersAtom).text,
  (_get, set, text: string) => set(gameFiltersAtom, (filters) => ({ ...filters, text })),
);

export const hasGameFiltersAtom = atom((get) => {
  const { text, system, decade } = get(gameFiltersAtom);
  return !!text.trim() || !!system || !!decade;
});

const MAX_RECENT_GAMES = 20;

/** The last game comes first. Kept on this device only. */
export const recentGamesAtom = safeAtomWithStorage<ArchiveItemSummary[]>('ia-recent-games-v1', []);

export const rememberGameAtom = atom(null, (get, set, game: ArchiveItemSummary) => {
  const others = get(recentGamesAtom).filter(({ identifier }) => identifier !== game.identifier);
  set(recentGamesAtom, [game, ...others].slice(0, MAX_RECENT_GAMES));
});

/** The game that chance brought. */
export const randomGameAtom = atom<ArchiveItemSummary | null>(null);
