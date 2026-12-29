import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EmulatorModal } from '@/components/EmulatorModal';
import { BestResult, KeyCard } from '@/components/games/GamePanel';
import { libraryItemsAtom, updateLibraryItemNotesAtom } from '@/store/favorites';
import { type ArchiveItemSummary, MAX_RESULT_LENGTH, MediaType } from '@/types';
import { libraryItemSchema } from '@/types/backupSchemas';
import { GAME_SYSTEMS } from '@/utils/games';
import en from '../../locales/en/recRoom.json';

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
    matches: isWide && query.includes('min-width: 1024px'),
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
    const coin = screen.getByText('recRoom:keys.actions.coin').parentElement;
    expect(coin?.querySelector('kbd')?.textContent).toBe('5');
    expect(screen.getByText('recRoom:keys.names.arrows')).toBeTruthy();
  });

  it('claims no keys where every game has its own', () => {
    show(<KeyCard game={doom} />);
    expect(document.querySelector('kbd')).toBeNull();
    expect(screen.getByText('recRoom:keys.advice.dos')).toBeTruthy();
  });

  it('has advice for every system', () => {
    expect(Object.keys(en.keys.advice)).toEqual(
      expect.arrayContaining([...GAME_SYSTEMS, 'unknown']),
    );
  });

  it('opens next to the game where there is room, and on request elsewhere', () => {
    setWide(true);
    show(<EmulatorModal item={doom} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'recRoom:keys.hide' }));
    expect(screen.queryByText('recRoom:keys.title')).toBeNull();
    cleanup();

    setWide(false);
    show(<EmulatorModal item={doom} onClose={vi.fn()} />);
    expect(screen.queryByText('recRoom:keys.title')).toBeNull();
    const frame = document.querySelector('iframe');
    fireEvent.click(screen.getByRole('button', { name: 'recRoom:keys.show' }));
    expect(screen.getByText('recRoom:keys.title')).toBeTruthy();
    // The same frame, or the game would start again.
    expect(document.querySelector('iframe')).toBe(frame);
  });
});

describe('best result', () => {
  const enter = (value: string) =>
    fireEvent.change(screen.getByRole('textbox'), { target: { value } });

  it('saves the game along with the first result', () => {
    const { unmount } = show(<BestResult game={doom} />);
    enter(' level 7 ');
    unmount();
    expect(savedDoom()).toMatchObject({ bestResult: 'level 7', emulator: 'dosbox', notes: '' });
  });

  it('does not save a game for an empty field', () => {
    const { unmount } = show(<BestResult game={doom} />);
    enter('7');
    enter(' ');
    unmount();
    expect(savedDoom()).toBeUndefined();
  });

  it('keeps the notes of a saved game, and can be emptied again', () => {
    const first = show(<BestResult game={doom} />);
    enter('7');
    first.unmount();
    store.set(updateLibraryItemNotesAtom, { id: doom.identifier, notes: 'E1M3' });
    const second = show(<BestResult game={doom} />);
    enter('');
    second.unmount();
    expect(savedDoom()).toMatchObject({ notes: 'E1M3' });
    expect(savedDoom()?.bestResult).toBeUndefined();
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
