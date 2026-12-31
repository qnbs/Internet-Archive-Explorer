import { atom } from 'jotai';
import { findTrackTexts } from '@/utils/recordingText';
import { addedAtom, playlistAtom } from './audioPlayer';

/** Notes which of the new tracks have a text. Only the player needs it, so it loads with that. */
export const noteTextsAtom = atom(null, (get, set) => {
  const hasTexts = new Map<string, boolean>();
  for (const { tracks, files } of get(addedAtom)) {
    const names = tracks.map(({ fileName = '' }) => ({ name: fileName }));
    findTrackTexts(files, names).forEach((texts, index) => {
      hasTexts.set(tracks[index].playableUrl, texts.length > 0);
    });
  }
  if (hasTexts.size === 0) return;
  set(addedAtom, []);
  set(playlistAtom, (playlist) =>
    playlist.map((track) => {
      const own = hasTexts.get(track.playableUrl);
      return own === undefined ? track : { ...track, hasTexts: own };
    }),
  );
});
