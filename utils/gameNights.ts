/** Games for one occasion, picked by hand. All of them start in the browser at the archive. */
export interface GameNight {
  key: 'two' | 'short' | 'puzzle' | 'story';
  /** In the order of the shelf. */
  games: readonly string[];
}

export const GAME_NIGHTS: readonly GameNight[] = [
  {
    key: 'two',
    games: [
      'arcade_joust',
      'msdos_Scorched_Earth_1991',
      'msdos_Bubble_Bobble_1988',
      'GorillasQbasic',
      'msdos_One_Must_Fall_2097_1994',
      'battle_chess_1988',
      'msdos_Wacky_Wheels_1994',
      'msdos_Spacewar_1985',
    ],
  },
  {
    key: 'short',
    games: [
      'msdos_Pac-Man_1983',
      'arcade_centiped',
      'msdos_Tetris_1986',
      'arcade_digdug',
      'zx_Jetpac_1983_Ultimate_Play_The_Game_16K',
      'msdos_Digger_1983_1983',
      'arcade_invaders',
      'win3_Mineswee',
      'msdos_Paratrooper_1982',
      'NibblesQbasic',
    ],
  },
  {
    key: 'puzzle',
    games: [
      'the_incredible_machine_1992',
      'lemmings_original_ms-dos_201705',
      'msdos_Lode_Runner_1983_1983',
      'msdos_sokoban_1984_spectrum_holobyte',
      'win3_Shang2DE',
      'a2_Boulder_Dash_1984_MicroLab',
      'arcade_blockout',
    ],
  },
  {
    key: 'story',
    games: [
      'msdos_Secret_of_Monkey_Island_The_1990',
      'msdos_Oregon_Trail_The_1990',
      'msdos_Zork_I_-_The_Great_Underground_Empire_1980',
      'msdos_Maniac_Mansion_1987',
      'msdos_Where_in_the_World_is_Carmen_Sandiego_Enhanced_1989',
      'msdos_Loom_1990',
      'msdos_Kings_Quest_VI_-_Heir_Today_Gone_Tomorrow_1992',
      'msdos_Hitchhikers_Guide_to_the_Galaxy_The_1984',
    ],
  },
];

export const gameNightQuery = ({ games }: GameNight): string =>
  `identifier:(${games.map((game) => `"${game}"`).join(' OR ')}) AND mediatype:software AND emulator:*`;
