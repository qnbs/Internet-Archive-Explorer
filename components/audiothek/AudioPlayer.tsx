import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { AlertCircle, ListMusic, Pause, SkipBack, SkipForward } from 'lucide-react';
import type React from 'react';
import { lazy, Suspense, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { useLanguage } from '@/hooks/useLanguage';
import {
  advanceOnTrackEndAtom,
  currentTrackAtom,
  isPlayingAtom,
  nextTrackAtom,
  playlistAtom,
  prevTrackAtom,
  togglePlayPauseAtom,
} from '@/store/audioPlayer';
import { logger } from '@/utils/logger';
import { PlayerTimeline, PlayerVolume } from './PlayerControls';
import { formatTrackSubtitle, TrackArtwork } from './TrackArtwork';
import { useAudioElement } from './useAudioElement';

const PlaylistPanel = lazy(() =>
  import('./PlaylistPanel').then((module) => ({ default: module.PlaylistPanel })),
);

/** The sound goes on without the lock screen if this file does not load. */
const PlayerSession = lazy(() =>
  import('./PlayerSession').catch((error) => {
    logger.warn('No buttons on the lock screen', error);
    return { default: () => null };
  }),
);

const ICON_BUTTON =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-ink hover:bg-page focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board transition-colors';

interface TransportProps {
  isPlaying: boolean;
  onPrev: () => void;
  onToggle: () => void;
  onNext: () => void;
}

const TransportControls: React.FC<TransportProps> = ({ isPlaying, onPrev, onToggle, onNext }) => {
  const { t } = useLanguage();
  return (
    <div className="flex flex-shrink-0 items-center gap-1">
      <button
        type="button"
        onClick={onPrev}
        aria-label={t('audiothek:player.previous')}
        className={ICON_BUTTON}
      >
        <SkipBack className="h-5 w-5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onToggle}
        aria-label={t(isPlaying ? 'audiothek:player.pause' : 'audiothek:player.play')}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-accent-600 text-white hover:bg-accent-700 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-board transition-colors"
      >
        {isPlaying ? (
          <Pause className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Icon name="play" className="h-5 w-5" />
        )}
      </button>
      <button
        type="button"
        onClick={onNext}
        aria-label={t('audiothek:player.next')}
        className={ICON_BUTTON}
      >
        <SkipForward className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
};

export const AudioPlayer: React.FC = () => {
  const { t } = useLanguage();
  const [isPlaylistOpen, setIsPlaylistOpen] = useState(false);

  const currentTrack = useAtomValue(currentTrackAtom);
  const playlist = useAtomValue(playlistAtom);
  const [isPlaying, setIsPlaying] = useAtom(isPlayingAtom);
  const next = useSetAtom(nextTrackAtom);
  const advanceOnTrackEnd = useSetAtom(advanceOnTrackEndAtom);
  const prev = useSetAtom(prevTrackAtom);
  const togglePlayPause = useSetAtom(togglePlayPauseAtom);

  const { audioRef, playbackError } = useAudioElement({
    track: currentTrack,
    isPlaying,
    onEnded: advanceOnTrackEnd,
    onPlayingChange: setIsPlaying,
  });

  if (!currentTrack) return null;

  const primaryTitle = currentTrack.trackTitle || currentTrack.title;
  const subtitle = formatTrackSubtitle(currentTrack);

  return (
    <section
      aria-label={t('audiothek:player.nowPlaying')}
      className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] left-0 right-0 z-30 md:bottom-0 md:left-60 animate-fade-in motion-reduce:animate-none"
    >
      <div className="relative border-t border-line bg-raised px-3 py-2 text-ink shadow-dialog">
        <div className="flex flex-col gap-1.5 lg:flex-row lg:items-center lg:gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <TrackArtwork key={currentTrack.identifier} identifier={currentTrack.identifier} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-ink">{primaryTitle}</p>
              {subtitle && <p className="truncate text-xs text-soft">{subtitle}</p>}
              {playbackError && (
                <p
                  role="status"
                  className="mt-0.5 flex items-center gap-1 truncate text-xs font-medium text-ink"
                >
                  <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
                  <span>{t('audiothek:player.playbackError')}</span>
                </p>
              )}
            </div>
            <TransportControls
              isPlaying={isPlaying}
              onPrev={prev}
              onToggle={togglePlayPause}
              onNext={next}
            />
            <button
              type="button"
              onClick={() => setIsPlaylistOpen((open) => !open)}
              aria-label={t('audiothek:player.playlist')}
              aria-expanded={isPlaylistOpen}
              aria-haspopup="dialog"
              className={`relative ${ICON_BUTTON} ${isPlaylistOpen ? 'bg-accent-500/15 text-link' : ''}`}
            >
              <ListMusic className="h-5 w-5" aria-hidden="true" />
              {playlist.length > 1 && (
                <span className="ml-1 text-xs font-semibold tabular-nums">{playlist.length}</span>
              )}
            </button>
          </div>
          <PlayerTimeline className="w-full lg:max-w-xs lg:flex-1" />
          <PlayerVolume className="max-lg:!hidden" />
        </div>
        <Suspense fallback={null}>
          <PlayerSession track={currentTrack} />
        </Suspense>
        <Suspense fallback={null}>
          {isPlaylistOpen && <PlaylistPanel onClose={() => setIsPlaylistOpen(false)} />}
        </Suspense>
        <audio ref={audioRef} />
      </div>
    </section>
  );
};

export default AudioPlayer;
