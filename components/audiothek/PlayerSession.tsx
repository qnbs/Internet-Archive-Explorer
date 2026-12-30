import { useAtomValue, useSetAtom, useStore } from 'jotai';
import type React from 'react';
import { useEffect } from 'react';
import { useMediaSession } from '@/hooks/useMediaSession';
import { useSleepTimer } from '@/hooks/useSleepTimer';
import { useSpeed } from '@/hooks/useSpeed';
import {
  isPlayingAtom,
  nextTrackAtom,
  pausePlayerAtom,
  playerElementAtom,
  playlistAtom,
  prevTrackAtom,
  togglePlayPauseAtom,
} from '@/store/audioPlayer';
import type { PlayableTrack } from '@/types';

/** Lock screen, speed and sleep timer of the player. Only whoever has a playlist loads it. */
export const PlayerSession: React.FC<{ track: PlayableTrack; onReady: () => void }> = ({
  track,
  onReady,
}) => {
  useEffect(onReady, [onReady]);
  const store = useStore();
  const audio = useAtomValue(playerElementAtom);
  useSpeed(audio);
  useSleepTimer(audio);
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
