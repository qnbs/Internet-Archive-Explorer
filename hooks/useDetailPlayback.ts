import { atom, useAtom, useAtomValue, useSetAtom, useStore } from 'jotai';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { kindOf } from '@/components/shelf/finds';
import { useFilm } from '@/hooks/useFilm';
import {
  currentTrackAtom,
  isPlayingAtom,
  pausePlayerAtom,
  playItemAtom,
} from '@/store/audioPlayer';
import { filmToStartAtom } from '@/store/progress';
import { autoplayMediaAtom } from '@/store/settings';
import type { ArchiveFile, ArchiveItemSummary, ArchiveMetadata } from '@/types';
import { findPlayableAudioFile } from '@/utils/audioUtils';
import { type FilmPart, findPlayableVideoFiles } from '@/utils/mediaUtils';

const NO_FILMS: readonly FilmPart[] = [];

const findMedia = (item: ArchiveItemSummary, files: ArchiveFile[] = []) => {
  const kind = kindOf(item);
  return {
    films: kind === 'film' ? findPlayableVideoFiles(files, item.identifier) : NO_FILMS,
    recordingUrl: kind === 'audio' ? findPlayableAudioFile(files, item.identifier) : null,
  };
};

/** The find that can be heard right now. An album stays the same from track to track. */
const soundingIdAtom = atom((get) =>
  get(isPlayingAtom) ? (get(currentTrackAtom)?.identifier ?? null) : null,
);

/** Somebody wants to go on with this film. That counts for one time, also if it does not load. */
const useWish = (identifier: string) => {
  const [filmToStart, setFilmToStart] = useAtom(filmToStartAtom);
  const [wantedId, setWantedId] = useState<string | null>(null);
  // Another find in the same place, before this one was there.
  useEffect(() => () => setWantedId((id) => (id === identifier ? null : id)), [identifier]);
  useEffect(() => {
    if (filmToStart !== identifier) return;
    setWantedId(identifier);
    setFilmToStart(null);
  }, [filmToStart, identifier, setFilmToStart]);
  const fulfil = useCallback(() => setWantedId(null), []);
  return { isWished: wantedId === identifier, fulfil };
};

/** Starts a file once, unless somebody was faster, with this or with another one. */
const useAutoplay = (
  identifier: string,
  url: string | undefined,
  startedUrl: { current: string | null },
  start: () => void,
) => {
  const store = useStore();
  const { isWished, fulfil } = useWish(identifier);
  const startsAlways = useAtomValue(autoplayMediaAtom);
  const isWanted = startsAlways || isWished;
  // Taken when the find opens, because its files may take a while to arrive.
  const idBefore = useRef<string | null>(null);
  useEffect(() => {
    // Runs again for another find that opens in the same place.
    if (identifier) idBefore.current = store.get(soundingIdAtom);
  }, [identifier, store]);
  useEffect(() => {
    if (!isWanted || !url) return;
    const timer = setTimeout(() => {
      const id = store.get(soundingIdAtom);
      const hasOtherBegun = id !== null && id !== idBefore.current;
      if (startedUrl.current !== url && !hasOtherBegun) start();
      fulfil();
    }, 100);
    return () => clearTimeout(timer);
  }, [url, isWanted, startedUrl, start, store, fulfil]);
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

type PlayableMedia = { url: string; type: 'audio' | 'video' };

const mediaOf = (part: FilmPart | undefined, recordingUrl: string | null): PlayableMedia | null => {
  if (part) return { url: part.url, type: 'video' };
  return recordingUrl ? { url: recordingUrl, type: 'audio' } : null;
};

/** What can be heard or seen of a find, and the one button for it. */
export const useDetailPlayback = (
  item: ArchiveItemSummary,
  metadata: ArchiveMetadata | undefined,
) => {
  const startedUrl = useRef<string | null>(null);
  const { films, recordingUrl } = useMemo(() => findMedia(item, metadata?.files), [metadata, item]);
  const recording = useRecording(item, metadata?.files);
  const { mediaRef, mediaEventListeners, film, ...filmControl } = useFilm(item.identifier, films);
  const playableMedia = mediaOf(film.part, recordingUrl);
  const url = playableMedia?.url;
  const { isPlaying, start, pause } = film.part ? filmControl : recording;
  useEffect(() => {
    if (isPlaying && url) startedUrl.current = url;
  }, [isPlaying, url]);
  useAutoplay(item.identifier, url, startedUrl, start);

  return {
    isPlaying,
    isInPlayer: recording.isInPlayer,
    playableMedia,
    film,
    mediaRef,
    handlePlayPause: isPlaying ? pause : start,
    mediaEventListeners,
  };
};
