import { useAtomValue, useSetAtom } from 'jotai';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { kindOf } from '@/components/shelf/finds';
import {
  currentTrackAtom,
  isPlayingAtom,
  pausePlayerAtom,
  playItemAtom,
} from '@/store/audioPlayer';
import { autoplayMediaAtom } from '@/store/settings';
import type { ArchiveFile, ArchiveItemSummary, ArchiveMetadata } from '@/types';
import { logger } from '@/utils/logger';
import { findPlayableFile } from '@/utils/mediaUtils';

const resolvePlayableMedia = (
  item: ArchiveItemSummary,
  metadata: ArchiveMetadata | undefined,
): { url: string; type: 'audio' | 'video' } | null => {
  if (!metadata) return null;
  const kind = kindOf(item);
  if (kind !== 'audio' && kind !== 'film') return null;
  const type = kind === 'film' ? 'video' : 'audio';
  const url = findPlayableFile(metadata.files ?? [], item.identifier, type);
  return url ? { url, type } : null;
};

/** Starts a file once, unless somebody was faster. */
const useAutoplay = (
  url: string | undefined,
  startedUrl: { current: string | null },
  start: () => void,
) => {
  const isWanted = useAtomValue(autoplayMediaAtom);
  useEffect(() => {
    if (!isWanted || !url) return;
    const timer = setTimeout(() => {
      if (startedUrl.current !== url) start();
    }, 100);
    return () => clearTimeout(timer);
  }, [url, isWanted, startedUrl, start]);
};

/** Recordings run in the player of the app, so that they go on when the details are closed. */
const useRecording = (item: ArchiveItemSummary, files: ArchiveFile[] | undefined) => {
  const track = useAtomValue(currentTrackAtom);
  const isInPlayer = kindOf(item) === 'audio' && track?.identifier === item.identifier;
  const isPlaying = useAtomValue(isPlayingAtom) && isInPlayer;
  const play = useSetAtom(playItemAtom);
  const pause = useSetAtom(pausePlayerAtom);
  const start = useCallback(() => void play(item, files), [play, item, files]);
  return { isInPlayer, isPlaying, start, pause };
};

/** A film has its own picture and controls. While it runs, the player is silent, and back. */
const useFilm = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const mediaRef = useRef<HTMLVideoElement>(null);
  const isPlayerOn = useAtomValue(isPlayingAtom);
  const pausePlayer = useSetAtom(pausePlayerAtom);
  useEffect(() => {
    if (isPlayerOn) mediaRef.current?.pause();
  }, [isPlayerOn]);

  const start = useCallback(() => {
    mediaRef.current?.play().catch((e) => logger.error('Media play failed:', e));
  }, []);
  const pause = useCallback(() => mediaRef.current?.pause(), []);
  const mediaEventListeners = {
    onPlay: () => {
      pausePlayer();
      setIsPlaying(true);
    },
    onPause: () => setIsPlaying(false),
    onEnded: () => setIsPlaying(false),
  };
  return { isPlaying, start, pause, mediaRef, mediaEventListeners };
};

/** What can be heard or seen of a find, and the one button for it. */
export const useDetailPlayback = (
  item: ArchiveItemSummary,
  metadata: ArchiveMetadata | undefined,
) => {
  const startedUrl = useRef<string | null>(null);
  const playableMedia = useMemo(() => resolvePlayableMedia(item, metadata), [metadata, item]);
  const recording = useRecording(item, metadata?.files);
  const { mediaRef, mediaEventListeners, ...film } = useFilm();
  const { isPlaying, start, pause } = playableMedia?.type === 'video' ? film : recording;
  const url = playableMedia?.url;
  useEffect(() => {
    if (isPlaying && url) startedUrl.current = url;
  }, [isPlaying, url]);
  useAutoplay(url, startedUrl, start);

  return {
    isPlaying,
    isInPlayer: recording.isInPlayer,
    playableMedia,
    mediaRef,
    handlePlayPause: isPlaying ? pause : start,
    mediaEventListeners,
  };
};
