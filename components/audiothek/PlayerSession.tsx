import { useAtomValue, useSetAtom, useStore } from 'jotai';
import type React from 'react';
import { useEffect, useLayoutEffect } from 'react';
import { useMediaSession } from '@/hooks/useMediaSession';
import { useSleepTimer } from '@/hooks/useSleepTimer';
import { useSpeed } from '@/hooks/useSpeed';
import {
  addedAtom,
  isPlayingAtom,
  nextTrackAtom,
  pausePlayerAtom,
  playerElementAtom,
  playlistAtom,
  prevTrackAtom,
  togglePlayPauseAtom,
} from '@/store/audioPlayer';
import { noteTextsAtom } from '@/store/trackTexts';
import type { PlayableTrack } from '@/types';

/** Before the page is drawn, so that the button for the text does not come and go. */
const useTextsOfNewTracks = () => {
  const added = useAtomValue(addedAtom);
  const noteTexts = useSetAtom(noteTextsAtom);
  useLayoutEffect(() => {
    if (added.length > 0) noteTexts();
  }, [added, noteTexts]);
};

/** Lock screen, speed, sleep timer and texts of the player. Only whoever has a playlist loads it. */
export const PlayerSession: React.FC<{ track: PlayableTrack; onReady: () => void }> = ({
  track,
  onReady,
}) => {
  useEffect(onReady, [onReady]);
  const store = useStore();
  const audio = useAtomValue(playerElementAtom);
  useSpeed(audio);
  useSleepTimer(audio);
  useTextsOfNewTracks();
  const hasOthers = useAtomValue(playlistAtom).length > 1;
  const toggle = useSetAtom(togglePlayPauseAtom);
  const pause = useSetAtom(pausePlayerAtom);
  const next = useSetAtom(nextTrackAtom);
  const previous = useSetAtom(prevTrackAtom);
  useMediaSession(
    audio,
    {
      identifier: track.identifier,
      title: track.trackTitle || track.title,
      creator: track.creator,
      album: track.trackTitle ? track.title : '',
    },
    {
      play: () => {
        if (!store.get(isPlayingAtom)) toggle();
      },
      pause,
      next: hasOthers ? next : undefined,
      previous: hasOthers ? previous : undefined,
    },
  );
  return null;
};

export default PlayerSession;
