import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { afterEach, expect, it, vi } from 'vitest';
import { GameNightShelf } from '@/components/games/GameNightShelf';
import { type ArchiveItemSummary, MediaType } from '@/types';
import { GAME_NIGHTS } from '@/utils/gameNights';
import en from '../../locales/en/recRoom.json';

const queries: string[] = [];
const game = (identifier: string): ArchiveItemSummary => ({
  identifier,
  title: identifier,
  publicdate: '',
  mediatype: MediaType.Software,
  emulator: 'dosbox',
});

vi.mock('@/hooks/useLanguage', () => {
  const t = (key: string, values?: { title?: string }) => values?.title ?? key;
  return { useLanguage: () => ({ language: 'en', t }) };
});
vi.mock('@/components/ui/WhenNear', () => ({
  WhenNear: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('@/hooks/useArchivalItems', () => ({
  useArchivalItems: (query: string) => {
    queries.push(query);
    // The archive answers in its own order, and one game is gone.
    const items = [...query.matchAll(/"([^"]+)"/g)].map(([, id]) => game(id)).reverse();
    return { items: items.slice(1), isLoading: false, error: null, refetch: vi.fn() };
  },
}));

afterEach(cleanup);

it('shows the games of the chosen night in the picked order, without missing ones', () => {
  const nothing = () => undefined;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = nothing;
      disconnect = nothing;
    },
  );
  render(
    <Provider store={createStore()}>
      <GameNightShelf />
    </Provider>,
  );
  const puzzle = screen.getByRole('button', { name: 'recRoom:night.names.puzzle' });
  fireEvent.click(puzzle);
  expect(puzzle.getAttribute('aria-pressed')).toBe('true');
  const { games } = GAME_NIGHTS.find(({ key }) => key === 'puzzle') ?? { games: [] };
  const shown = screen
    .getAllByRole('article')
    .map((card) => card.querySelector('[title]')?.getAttribute('title'));
  expect(shown).toEqual(games.slice(0, -1));
  expect(queries[queries.length - 1]).toContain('emulator:*');
});

it('has a name and a line for every night, and no game twice', () => {
  const keys = GAME_NIGHTS.map(({ key }) => key);
  expect(Object.keys(en.night.names)).toEqual(keys);
  expect(Object.keys(en.night.notes)).toEqual(keys);
  const all = GAME_NIGHTS.flatMap(({ games }) => games);
  expect(new Set(all).size).toBe(all.length);
});
