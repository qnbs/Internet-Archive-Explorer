import { createStore } from 'jotai';
import { describe, expect, it } from 'vitest';
import { recentGamesAtom, rememberGameAtom } from '@/store/games';
import { type ArchiveItemSummary, MediaType } from '@/types';
import { toArchiveItemSummary } from '@/utils/archiveItemUtils';
import {
  buildGameQuery,
  consoleName,
  gameTitle,
  gameYear,
  isMadeForKeyboard,
  systemOf,
} from '@/utils/games';

const game = (identifier: string, emulator?: string): ArchiveItemSummary => ({
  identifier,
  title: identifier,
  publicdate: '',
  mediatype: MediaType.Software,
  emulator,
});

describe('games', () => {
  it('asks only for games that start in the browser', () => {
    expect(buildGameQuery({ system: 'arcade' })).toBe(
      'collection:(internetarcade) AND mediatype:software AND emulator:*',
    );
  });

  it('adds words and years, and leaves out signs with a meaning for the archive', () => {
    const query = buildGameQuery({ system: 'dos', text: 'Pac-Man: "2"', decade: 1980 });
    expect(query).toContain('title:(pac man 2*)');
    expect(query).toContain('year:[1980 TO 1989]');
    expect(buildGameQuery({ text: ' ?! ' })).not.toContain('title');
    expect(buildGameQuery({ text: 'Trick OR Treat' })).toContain('title:(trick or treat*)');
  });

  it.each([
    ['msdos_Doom_1993', 'dosbox', 'dos', true],
    ['win3_Pipe', 'dosbox', 'windows', true],
    ['a2_Zork', 'apple2ee', 'apple', true],
    ['arcade_defender', 'defender', 'arcade', false],
    ['sg_Sonic', 'genesis', 'console', false],
    ['something', 'unheard-of', undefined, false],
  ])('knows the system of %s', (identifier, emulator, system, isForKeyboard) => {
    expect(systemOf(game(identifier, emulator))).toBe(system);
    expect(isMadeForKeyboard(game(identifier, emulator))).toBe(isForKeyboard);
  });

  it('names consoles by their real name', () => {
    expect(consoleName(game('x', 'a2600'))).toBe('Atari 2600');
    expect(systemOf(game('nes_Elite', 'nes'))).toBe('console');
  });

  it.each([
    ['Apple IIgs: Pirates! (1988)(Microprose)', 'Pirates!'],
    ['Atari 2600: Pitfall', 'Pitfall'],
    ['Oregon Trail, The', 'The Oregon Trail'],
    ['Jetpac [16K]', 'Jetpac'],
    ['Lemmings', 'Lemmings'],
    ['(1984)', '(1984)'],
  ])('shows the file name %s as a title', (title, expected) => {
    expect(gameTitle(title)).toBe(expected);
  });

  it('finds the year in the title if the archive does not state it', () => {
    expect(gameYear({ title: 'Pirates! (1988)(Microprose)' })).toBe('1988');
    expect(gameYear({ title: 'Pirates!', year: '1987' })).toBe('1987');
    expect(gameYear({ title: 'Pirates!' })).toBeUndefined();
  });

  it('keeps system and year when a link opens a game', () => {
    const metadata = { ...game('msdos_Doom', 'dosbox'), date: '1993-12-10' };
    expect(toArchiveItemSummary({ metadata, files: [] })).toMatchObject({
      year: '1993',
      emulator: 'dosbox',
    });
  });

  it('remembers the last games once each, the latest first', () => {
    const store = createStore();
    for (const name of ['a', 'b', 'a']) store.set(rememberGameAtom, game(name));
    expect(store.get(recentGamesAtom).map(({ identifier }) => identifier)).toEqual(['a', 'b']);
    for (let index = 0; index < 30; index++) store.set(rememberGameAtom, game(`g${index}`));
    expect(store.get(recentGamesAtom)).toHaveLength(20);
  });
});
