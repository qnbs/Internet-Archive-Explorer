import { atom } from 'jotai';
import { isPlayingAtom, playerElementAtom, seekAtom } from './audioPlayer';

/** Plays the recording from a place. The playlist, the speed and the sleep timer stay as they are. */
export const playFromAtom = atom(null, (get, set, { start }: { start: number }) => {
  const audio = get(playerElementAtom);
  if (!audio) return;
  if (audio.readyState > 0) set(seekAtom, start);
  else {
    // Nobody has pressed play since the page was opened. Loaded, it would go to the last place.
    const address = audio.src;
    const go = () => {
      const isSame = get(playerElementAtom) === audio && audio.src === address;
      if (isSame) set(seekAtom, start);
    };
    // Another recording in the meantime ends the wait, also if this one comes back later.
    const wait = new AbortController();
    audio.addEventListener('loadedmetadata', go, { once: true, signal: wait.signal });
    audio.addEventListener('emptied', () => wait.abort(), { once: true, signal: wait.signal });
  }
  set(isPlayingAtom, true);
});
