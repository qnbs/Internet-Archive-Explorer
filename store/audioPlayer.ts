import { atom, type Getter, type Setter } from 'jotai';
import { getItemMetadata } from '@/services/archiveService';
import type { ArchiveFile, ArchiveItemSummary, PlayableTrack } from '@/types';
import type { Progress } from '@/types/progress';
import { findPlayableAudioFiles } from '@/utils/audioUtils';
import { logger } from '@/utils/logger';
import { fileToGoOn, findProgress, isDone } from '@/utils/progress';
import { progressAtom } from './progress';
import { safeAtomWithStorage } from './safeStorage';
import { toastAtom } from './toast';

// --- Base State Atoms ---
export const playlistAtom = safeAtomWithStorage<PlayableTrack[]>('audio-playlist', []);
export const currentTrackIndexAtom = safeAtomWithStorage<number>('audio-current-index', -1);
export const isPlayingAtom = atom<boolean>(false);
export const playerVolumeAtom = safeAtomWithStorage<number>('audio-volume', 1);

/** The one audio element of the app, and where it is. The player keeps both up to date. */
export const playerElementAtom = atom<HTMLAudioElement | null>(null);
export const playerTimeAtom = atom({ currentTime: 0, duration: 0 });

export const seekAtom = atom(null, (get, set, seconds: number) => {
  const audio = get(playerElementAtom);
  if (!audio || !Number.isFinite(seconds)) return;
  audio.currentTime = seconds;
  set(playerTimeAtom, (time) => ({ ...time, currentTime: seconds }));
});

/** When it stops by itself: at a time, in milliseconds since 1970, or at the end of the part. */
export type Sleep = { minutes: number; endsAt: number } | 'endOfPart' | null;
export const sleepAtom = atom<Sleep>(null);

/** Whether the track is only the next one in the row, and not one that somebody looked for. */
export const isSkippedAtom = atom(false);

let latestPlayRequestId = 0;
let playlistGeneration = 0;
const inFlightQueueIds = new Set<string>();

// --- Derived Read-only Atoms ---
export const currentTrackAtom = atom<PlayableTrack | null>((get) => {
  const playlist = get(playlistAtom);
  const index = get(currentTrackIndexAtom);
  return playlist[index] || null;
});

const deriveTrackTitle = (fileName: string): string => {
  const baseName = fileName.split('/').pop() ?? fileName;
  const withoutExt = baseName.replace(/\.[^.]+$/, '');
  return withoutExt.replace(/[_]+/g, ' ').trim() || baseName;
};

const tracksOf = (item: ArchiveItemSummary, files: ArchiveFile[]): PlayableTrack[] => {
  const tracks = findPlayableAudioFiles(files, item.identifier);
  const isMultiTrack = tracks.length > 1;
  return tracks.map(({ url, duration, name, title }) => ({
    ...item,
    playableUrl: url,
    duration,
    fileName: name,
    trackTitle: title ?? (isMultiTrack ? deriveTrackTitle(name) : undefined),
  }));
};

const filesOf = async ({ identifier }: ArchiveItemSummary): Promise<ArchiveFile[]> => {
  try {
    const { files } = await getItemMetadata(identifier);
    return Array.isArray(files) ? files : [];
  } catch {
    return [];
  }
};

/** Notes later which tracks have a text. Nothing waits for that, least of all the sound. */
const noteTexts = async (set: Setter, tracks: PlayableTrack[], files: ArchiveFile[]) => {
  try {
    const { findTrackTexts } = await import('@/utils/recordingText');
    const texts = findTrackTexts(
      files,
      tracks.map(({ fileName = '' }) => ({ name: fileName })),
    );
    const known = new Map(tracks.map((track, index) => [track.playableUrl, texts[index]]));
    set(playlistAtom, (playlist) =>
      playlist.map((track) => {
        const own = known.get(track.playableUrl);
        return own ? { ...track, hasTexts: own.length > 0 } : track;
      }),
    );
  } catch (error) {
    // The button stays, and its window finds out.
    logger.warn('Not known which tracks have a text', error);
  }
};

/** The track of a find to go on with, or its first one. -1 if the playlist has none of it. */
const findStartIndex = (
  progress: readonly Progress[],
  playlist: PlayableTrack[],
  identifier: string,
): number => {
  const names = playlist.flatMap((track) =>
    track.identifier === identifier && track.fileName ? [track.fileName] : [],
  );
  const name = fileToGoOn(progress, identifier, names);
  const isOfFind = (track: PlayableTrack) => track.identifier === identifier;
  const index = playlist.findIndex((track) => isOfFind(track) && name && track.fileName === name);
  return index === -1 ? playlist.findIndex(isOfFind) : index;
};

// --- Action Atoms (Write-only) ---

/** Makes room for another sound, also if a recording is only about to start. */
export const pausePlayerAtom = atom(null, (_get, set) => {
  latestPlayRequestId += 1;
  set(isPlayingAtom, false);
  set(claimAtom, null);
});

/** Who reads a text aloud. A book can open over another text, and only one of them speaks. */
interface Reader {
  id: string;
  /** The voice is missing yet. Until it is there, a recording goes on. */
  isWaiting: boolean;
}
const claimAtom = atom<Reader | null>(null);
/** Only one sound at a time: a reader ends recordings, and whatever starts a recording ends it. */
export const readerAtom = atom((get) => {
  const reader = get(claimAtom);
  return reader?.isWaiting || !get(isPlayingAtom) ? reader : null;
});
export const awaitVoiceAtom = atom(null, (_get, set, id: string) => {
  set(claimAtom, { id, isWaiting: true });
});
/** A recording may have started in the very moment the voice came. Then the reader stays silent. */
export const startReaderAtom = atom(null, (get, set, id: string) => {
  if (get(claimAtom)?.id !== id) return;
  set(pausePlayerAtom);
  set(claimAtom, { id, isWaiting: false });
});
export const stopReaderAtom = atom(null, (get, set, id: string) => {
  if (get(claimAtom)?.id === id) set(claimAtom, null);
});
export const isReadingAtom = atom((get) => get(readerAtom)?.isWaiting === false);

/** Goes on with a find that is in the playlist. Returns whether it is. */
const startFrom = (get: Getter, set: Setter, identifier: string): boolean => {
  const index = findStartIndex(get(progressAtom), get(playlistAtom), identifier);
  if (index === -1) return false;
  set(isSkippedAtom, false);
  set(currentTrackIndexAtom, index);
  set(isPlayingAtom, true);
  return true;
};

/** After a reload the playlist can still be at a chapter that was heard to its end. */
const isAtHeardTrack = (get: Getter): boolean => {
  const track = get(currentTrackAtom);
  const audio = get(playerElementAtom);
  if (!track?.fileName || (audio && audio.currentTime > 0 && !audio.ended)) return false;
  const file = { identifier: track.identifier, file: track.fileName };
  const progress = findProgress(get(progressAtom), file);
  return progress !== undefined && isDone(progress);
};

/**
 * With `known` files it starts at once, within the click. Some browsers only allow sound then.
 */
export const playItemAtom = atom(
  null,
  async (get, set, item: ArchiveItemSummary, known?: ArchiveFile[]) => {
    const requestId = ++latestPlayRequestId;
    if (get(currentTrackAtom)?.identifier === item.identifier && !isAtHeardTrack(get)) {
      // It goes on where it was, and not from the first track.
      set(isPlayingAtom, true);
      return;
    }
    if (startFrom(get, set, item.identifier)) return;

    const files = known ?? (await filesOf(item));
    if (requestId !== latestPlayRequestId) return;
    const newTracks = tracksOf(item, files);

    if (newTracks.length === 0) {
      set(toastAtom, { type: 'error', i18nKey: 'audiothek:toast.noPlayableAudio' });
      return;
    }
    if (startFrom(get, set, item.identifier)) return;
    set(playlistAtom, [...get(playlistAtom), ...newTracks]);
    startFrom(get, set, item.identifier);
    void noteTexts(set, newTracks, files);
  },
);

export const addToQueueAtom = atom(
  null,
  async (get, set, item: ArchiveItemSummary): Promise<void> => {
    const generation = playlistGeneration;
    const queueKey = `${generation}:${item.identifier}`;
    const hasItem = get(playlistAtom).some((track) => track.identifier === item.identifier);
    if (hasItem || inFlightQueueIds.has(queueKey)) {
      set(toastAtom, { type: 'info', i18nKey: 'audiothek:toast.alreadyInPlaylist' });
      return;
    }

    inFlightQueueIds.add(queueKey);
    try {
      const files = await filesOf(item);
      if (generation !== playlistGeneration) return;
      const newTracks = tracksOf(item, files);

      if (newTracks.length === 0) {
        set(toastAtom, { type: 'error', i18nKey: 'audiothek:toast.noPlayableAudio' });
        return;
      }

      const freshPlaylist = get(playlistAtom);
      if (freshPlaylist.some((track) => track.identifier === item.identifier)) {
        set(toastAtom, { type: 'info', i18nKey: 'audiothek:toast.alreadyInPlaylist' });
        return;
      }

      set(playlistAtom, [...freshPlaylist, ...newTracks]);
      void noteTexts(set, newTracks, files);
      if (newTracks.length > 1) {
        set(toastAtom, {
          type: 'success',
          i18nKey: 'audiothek:toast.addedTracksToQueue',
          i18nParams: { count: newTracks.length },
        });
      } else {
        set(toastAtom, { type: 'success', i18nKey: 'audiothek:toast.addedToQueue' });
      }
    } finally {
      inFlightQueueIds.delete(queueKey);
    }
  },
);

export const playTrackAtIndexAtom = atom(null, (get, set, index: number) => {
  const playlist = get(playlistAtom);
  if (index < 0 || index >= playlist.length) return;
  latestPlayRequestId += 1;
  set(isSkippedAtom, false);
  set(currentTrackIndexAtom, index);
  set(isPlayingAtom, true);
});

export const togglePlayPauseAtom = atom(null, (get, set) => {
  if (get(playlistAtom).length === 0) return;
  const track = get(currentTrackAtom);
  if (track && !get(isPlayingAtom) && isAtHeardTrack(get)) {
    startFrom(get, set, track.identifier);
    return;
  }
  set(isPlayingAtom, (v) => !v);
});

/**
 * Advances automatically when the current track finishes, without invalidating
 * an explicit pending `playItemAtom` request and stopping cleanly at album end.
 */
export const advanceOnTrackEndAtom = atom(null, (get, set) => {
  const playlist = get(playlistAtom);
  if (playlist.length === 0) return;
  if (get(sleepAtom) === 'endOfPart') {
    set(sleepAtom, null);
    set(isPlayingAtom, false);
    return;
  }
  const currentIndex = get(currentTrackIndexAtom);
  if (currentIndex + 1 < playlist.length) {
    set(isSkippedAtom, true);
    set(currentTrackIndexAtom, currentIndex + 1);
    set(isPlayingAtom, true);
  } else {
    set(isPlayingAtom, false);
  }
});

/** Goes on in the row, from the last track to the first one and back. */
const skip = (get: Getter, set: Setter, steps: 1 | -1) => {
  const { length } = get(playlistAtom);
  if (length === 0) return;
  latestPlayRequestId += 1;
  // The same track again, which nobody loads a second time.
  if (length === 1) set(seekAtom, 0);
  set(isSkippedAtom, true);
  set(currentTrackIndexAtom, (get(currentTrackIndexAtom) + steps + length) % length);
  set(isPlayingAtom, true);
};

export const nextTrackAtom = atom(null, (get, set) => skip(get, set, 1));
export const prevTrackAtom = atom(null, (get, set) => skip(get, set, -1));

export const removeFromPlaylistAtom = atom(null, (get, set, index: number) => {
  const playlist = get(playlistAtom);
  if (index < 0 || index >= playlist.length) return;
  const currentIndex = get(currentTrackIndexAtom);

  const newPlaylist = playlist.filter((_, i) => i !== index);
  set(playlistAtom, newPlaylist);

  if (index === currentIndex) {
    if (newPlaylist.length === 0) {
      set(currentTrackIndexAtom, -1);
      set(isPlayingAtom, false);
    } else if (index >= newPlaylist.length) {
      set(currentTrackIndexAtom, newPlaylist.length - 1);
    }
  } else if (index < currentIndex) {
    set(currentTrackIndexAtom, currentIndex - 1);
  }
});

export const clearPlaylistAtom = atom(null, (_get, set) => {
  latestPlayRequestId += 1;
  playlistGeneration += 1;
  set(playlistAtom, []);
  set(currentTrackIndexAtom, -1);
  set(isPlayingAtom, false);
});
