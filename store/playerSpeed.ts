import { atom } from 'jotai';
import type { PlayableTrack } from '@/types';
import { toList } from '@/utils/itemFacts';
import { currentTrackAtom } from './audioPlayer';
import { safeAtomWithStorage } from './safeStorage';

export const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2] as const;
export type Speed = (typeof SPEEDS)[number];

const SPOKEN_WORD: ReadonlySet<string> = new Set([
  'librivoxaudio',
  'audio_bookspoetry',
  'oldtimeradio',
  'radioprograms',
  'radio',
  'podcasts',
  'audio_news',
]);

export const isSpokenWord = ({ collection }: Pick<PlayableTrack, 'collection'>): boolean =>
  toList(collection).some((name) => SPOKEN_WORD.has(name));

const storedSpeedAtom = safeAtomWithStorage<number>('audio-speed', 1);
/** For music, or whatever it is. It ends with the find and is never remembered. */
const passingSpeedAtom = atom<{ identifier: string; speed: Speed } | null>(null);

const known = (speed: number | undefined): Speed => SPEEDS.find((own) => own === speed) ?? 1;

/** How fast the recording runs. The same for everything spoken, also the next time. */
export const speedAtom = atom(
  (get): Speed => {
    const track = get(currentTrackAtom);
    if (!track) return 1;
    if (isSpokenWord(track)) return known(get(storedSpeedAtom));
    const passing = get(passingSpeedAtom);
    return passing?.identifier === track.identifier ? passing.speed : 1;
  },
  (get, set, speed: Speed) => {
    const track = get(currentTrackAtom);
    if (!track) return;
    if (isSpokenWord(track)) set(storedSpeedAtom, speed);
    else set(passingSpeedAtom, { identifier: track.identifier, speed });
  },
);
