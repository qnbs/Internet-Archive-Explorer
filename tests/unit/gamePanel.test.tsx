import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EmulatorModal } from '@/components/EmulatorModal';
import { BestResult, KeyCard } from '@/components/games/GamePanel';
import {
  libraryItemsAtom,
  removeLibraryItemsAtom,
  updateBestResultAtom,
  updateLibraryItemNotesAtom,
} from '@/store/favorites';
import { type ArchiveItemSummary, MAX_RESULT_LENGTH, MediaType } from '@/types';
import { libraryItemSchema } from '@/types/backupSchemas';
import { keyCardOf, NAMED_KEYS } from '@/utils/gameKeys';
import { CONSOLES, GAME_SYSTEMS } from '@/utils/games';
import en from '../../locales/en/gameCard.json';

vi.mock('@/hooks/useLanguage', () => {
  const t = (key: string) => key;
  return { useLanguage: () => ({ language: 'en', t }) };
});

const game = (identifier: string, emulator: string): ArchiveItemSummary => ({
  identifier,
  title: identifier,
  publicdate: '',
  mediatype: MediaType.Software,
  emulator,
});
const doom = game('msdos_Doom_1993', 'dosbox');
const defender = game('arcade_defender', 'defender');

let store = createStore();
const show = (content: ReactNode) => render(<Provider store={store}>{content}</Provider>);
const savedDoom = () => store.get(libraryItemsAtom)[doom.identifier];

const setWide = (isWide: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: isWide && query.includes('landscape') && query.includes('min-width: 1024px'),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));

beforeEach(() => {
  localStorage.clear();
  store = createStore();
  store.set(libraryItemsAtom, {});
  setWide(false);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('keys of a system', () => {
  it('names the keys of an arcade machine', () => {
    show(<KeyCard game={defender} />);
    const coin = screen.getByText('gameCard:keys.actions.coin').parentElement;
    expect(coin?.querySelector('kbd')?.textContent).toBe('5');
    expect(screen.getByText('gameCard:keys.names.arrows')).toBeTruthy();
  });

  it.each([
    ['nes', 'start', '1'],
    ['a2600', 'start', '2'],
    ['a2600', 'select', '1'],
    ['a7800', 'start', 'U'],
    ['sms', 'pause', '1'],
    ['coleco', 'numbers', 'numpad'],
  ])('knows that on the %s "%s" is %s', (emulator, action, key) => {
    const { rows } = keyCardOf(game('cartridge', emulator));
    expect(rows.find((row) => row.action === action)?.keys).toEqual([key]);
  });

  it('has the keys of every console, and says where a controller has more buttons', () => {
    for (const emulator of CONSOLES.keys()) {
      const { rows } = keyCardOf(game('cartridge', emulator));
      expect(
        rows.some(({ action }) => action === 'button1'),
        emulator,
      ).toBe(true);
      const isStartGuessed = ['sms', 'smsj', 'coleco', 'vectrex'].includes(emulator);
      if (isStartGuessed) expect(rows.some(({ action }) => action === 'start')).toBe(false);
    }
    expect(keyCardOf(game('cartridge', 'snes')).advice).toBe('manyButtons');
  });

  it('has a text for every key and action', () => {
    const cards = [...CONSOLES.keys()].map((emulator) => keyCardOf(game('cartridge', emulator)));
    const rows = [...cards, keyCardOf(defender)].flatMap((card) => card.rows);
    for (const { action, keys } of rows) {
      expect(en.keys.actions).toHaveProperty(action);
      for (const key of keys) if (NAMED_KEYS.has(key)) expect(en.keys.names).toHaveProperty(key);
    }
  });

  it('claims no keys where every game has its own', () => {
    show(<KeyCard game={doom} />);
    expect(document.querySelector('kbd')).toBeNull();
    expect(screen.getByText('gameCard:keys.advice.dos')).toBeTruthy();
  });

  it('has advice for every system', () => {
    expect(Object.keys(en.keys.advice)).toEqual(
      expect.arrayContaining([...GAME_SYSTEMS, 'manyButtons', 'unknown']),
    );
  });

  it('opens next to the game where there is room, and on request elsewhere', () => {
    setWide(true);
    show(<EmulatorModal item={doom} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'gameCard:keys.hide' }));
    expect(screen.queryByText('gameCard:keys.title')).toBeNull();
    cleanup();

    setWide(false);
    show(<EmulatorModal item={doom} onClose={vi.fn()} />);
    expect(screen.queryByText('gameCard:keys.title')).toBeNull();
    const frame = document.querySelector('iframe');
    fireEvent.click(screen.getByRole('button', { name: 'gameCard:keys.show' }));
    expect(screen.getByText('gameCard:keys.title')).toBeTruthy();
    // The same frame, or the game would start again.
    expect(document.querySelector('iframe')).toBe(frame);
  });
});

describe('best result', () => {
  const enter = (value: string) =>
    fireEvent.change(screen.getByRole('textbox'), { target: { value } });

  it('saves the game along with the first result', () => {
    const { unmount } = show(<BestResult game={doom} isOnCard />);
    enter(' level 7 ');
    unmount();
    expect(savedDoom()).toMatchObject({ bestResult: 'level 7', emulator: 'dosbox', notes: '' });
  });

  it('does not save a game for an empty field', () => {
    const { unmount } = show(<BestResult game={doom} isOnCard />);
    enter('7');
    enter(' ');
    unmount();
    expect(savedDoom()).toBeUndefined();
  });

  it('keeps the notes of a saved game, and can be emptied again', () => {
    const first = show(<BestResult game={doom} isOnCard />);
    enter('7');
    first.unmount();
    store.set(updateLibraryItemNotesAtom, { id: doom.identifier, notes: 'E1M3' });
    const second = show(<BestResult game={doom} isOnCard />);
    enter('');
    second.unmount();
    expect(savedDoom()).toMatchObject({ notes: 'E1M3' });
    expect(savedDoom()?.bestResult).toBeUndefined();
  });

  it('does not bring back a game that was removed right after typing', () => {
    store.set(updateBestResultAtom, { game: doom, result: 'level 1', addsGame: true });
    const { unmount } = show(<BestResult game={doom} />);
    enter('level 2');
    act(() => store.set(removeLibraryItemsAtom, [doom.identifier]));
    unmount();
    expect(savedDoom()).toBeUndefined();
  });

  it('shows a result that was entered next to the running game, and does not undo it', () => {
    store.set(updateBestResultAtom, { game: doom, result: 'level 1', addsGame: true });
    const { unmount } = show(<BestResult game={doom} isOnCard />);
    const field = screen.getByRole<HTMLInputElement>('textbox');
    act(() => store.set(updateBestResultAtom, { game: doom, result: 'level 9' }));
    expect(field.value).toBe('level 9');
    enter('level 10');
    act(() => store.set(updateBestResultAtom, { game: doom, result: 'level 2' }));
    expect(field.value).toBe('level 10');
    unmount();
    expect(savedDoom()?.bestResult).toBe('level 10');
  });

  it('keeps a space at the end while somebody pauses', () => {
    vi.useFakeTimers();
    show(<BestResult game={doom} isOnCard />);
    enter('level ');
    act(() => vi.advanceTimersByTime(1500));
    expect(savedDoom()?.bestResult).toBe('level');
    expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe('level ');
  });

  it('survives a backup together with the machine the game needs', () => {
    const saved = { ...doom, notes: '', tags: [], collections: [], addedAt: 0 };
    expect(libraryItemSchema.parse({ ...saved, bestResult: '7' })).toMatchObject({
      bestResult: '7',
      emulator: 'dosbox',
    });
    expect(
      libraryItemSchema.parse({ ...saved, bestResult: 'x'.repeat(500) }).bestResult,
    ).toHaveLength(MAX_RESULT_LENGTH);
  });
});
