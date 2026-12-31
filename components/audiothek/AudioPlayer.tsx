import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import {
  AlertCircle,
  ListMusic,
  Moon,
  Pause,
  SkipBack,
  SkipForward,
  TextSearch,
} from 'lucide-react';
import type React from 'react';
import { lazy, Suspense, useCallback, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { PartFailed } from '@/components/PartFailed';
import { useLanguage } from '@/hooks/useLanguage';
import { useSleep } from '@/hooks/useSleep';
import {
  advanceOnTrackEndAtom,
  currentTrackAtom,
  isPlayingAtom,
  nextTrackAtom,
  playlistAtom,
  prevTrackAtom,
  togglePlayPauseAtom,
} from '@/store/audioPlayer';
import { loadAreaTexts } from '@/store/i18n';
import { speedAtom } from '@/store/playerSpeed';
import { logger } from '@/utils/logger';
import { PlayerTimeline, PlayerVolume } from './PlayerControls';
import { formatTrackSubtitle, TrackArtwork } from './TrackArtwork';
import { useAudioElement } from './useAudioElement';

type PanelProps = { onClose: () => void };

const LOADERS = {
  playlist: () => import('./PlaylistPanel').then((part) => part.PlaylistPanel),
  options: () => import('./PlayerOptions').then((part) => part.PlayerOptions),
  text: () =>
    Promise.all([import('./RecordingText'), loadAreaTexts('recordingText')]).then(
      ([part]) => part.RecordingText,
    ),
} satisfies Record<string, () => Promise<React.FC<PanelProps>>>;
type PanelName = keyof typeof LOADERS;

/** Without `loadPart`: loading the page again would stop the sound and forget the sleep timer. */
const lazyPanel = (name: PanelName) =>
  lazy(() =>
    LOADERS[name]().then(
      (Panel: React.FC<PanelProps>) => ({ default: Panel }),
      () => ({ default: failedPanel(name) }),
    ),
  );

/** A part that failed stays so forever. The next time the panel opens, it needs a new one. */
const failedPanel =
  (name: PanelName): React.FC<PanelProps> =>
  ({ onClose }) => {
    const renew = () => {
      PANELS[name] = lazyPanel(name);
      onClose();
    };
    return <PartFailed onClose={renew} />;
  };

const PANELS = {
  playlist: lazyPanel('playlist'),
  options: lazyPanel('options'),
  text: lazyPanel('text'),
};

/**
 * The sound goes on if this file does not load, but without the lock screen, speed, sleep timer and
 * text. So the buttons for these only show once it is there.
 */
const PlayerSession = lazy(() =>
  import('./PlayerSession').catch((error) => {
    logger.warn('No lock screen, speed and sleep timer', error);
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

interface OpenerProps {
  isOpen: boolean;
  onToggle: () => void;
}

const PlaylistButton: React.FC<OpenerProps> = ({ isOpen, onToggle }) => {
  const { t } = useLanguage();
  const { length } = useAtomValue(playlistAtom);
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={t('audiothek:player.playlist')}
      aria-expanded={isOpen}
      aria-haspopup="dialog"
      className={`relative ${ICON_BUTTON} ${isOpen ? 'bg-accent-500/15 text-link' : ''}`}
    >
      <ListMusic className="h-5 w-5" aria-hidden="true" />
      {length > 1 && <span className="ml-1 text-xs font-semibold tabular-nums">{length}</span>}
    </button>
  );
};

/** Shows the speed, and a moon while the sleep timer runs. */
const OptionsButton: React.FC<OpenerProps> = ({ isOpen, onToggle }) => {
  const { t, language } = useLanguage();
  const speed = `${useAtomValue(speedAtom).toLocaleString(language)}×`;
  const [sleep] = useSleep();
  const isSleepOn = sleep !== null;
  const state = [speed, isSleepOn && t('audiothek:player.sleepIsOn')].filter(Boolean).join(', ');
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`${t('audiothek:player.options')}: ${state}`}
      aria-expanded={isOpen}
      aria-haspopup="dialog"
      className={`flex-shrink-0 gap-1 px-2 text-sm font-semibold tabular-nums ${ICON_BUTTON} ${isOpen ? 'bg-accent-500/15 text-link' : ''}`}
    >
      {isSleepOn && <Moon className="h-4 w-4" aria-hidden="true" />}
      {speed}
    </button>
  );
};

/** Only if there can be a text to open. While it is open the button stays, also for other tracks. */
const TextButton: React.FC<OpenerProps> = ({ isOpen, onToggle }) => {
  const { t } = useLanguage();
  const hasTexts = useAtomValue(currentTrackAtom)?.hasTexts !== false;
  if (!hasTexts && !isOpen) return null;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={t('audiothek:player.text')}
      aria-expanded={isOpen}
      aria-haspopup="dialog"
      className={`flex-shrink-0 ${ICON_BUTTON} ${isOpen ? 'bg-accent-500/15 text-link' : ''}`}
    >
      <TextSearch className="h-5 w-5" aria-hidden="true" />
    </button>
  );
};

export const AudioPlayer: React.FC = () => {
  const { t } = useLanguage();
  const [openPanel, setOpenPanel] = useState<PanelName | null>(null);
  const closePanel = useCallback(() => setOpenPanel(null), []);
  const openerOf = (name: PanelName) => ({
    isOpen: openPanel === name,
    onToggle: () => setOpenPanel((open) => (open === name ? null : name)),
  });
  const Panel = openPanel && PANELS[openPanel];
  const [hasSession, setHasSession] = useState(false);
  const onSessionReady = useCallback(() => setHasSession(true), []);

  const currentTrack = useAtomValue(currentTrackAtom);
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
      data-covers="bottom"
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
            <PlaylistButton {...openerOf('playlist')} />
          </div>
          <div className="flex items-center gap-1 lg:max-w-sm lg:flex-1">
            <PlayerTimeline className="min-w-0 flex-1" />
            {hasSession && (
              <>
                <TextButton {...openerOf('text')} />
                <OptionsButton {...openerOf('options')} />
              </>
            )}
          </div>
          <PlayerVolume className="max-lg:!hidden" />
        </div>
        <Suspense fallback={null}>
          <PlayerSession track={currentTrack} onReady={onSessionReady} />
        </Suspense>
        <Suspense fallback={null}>{Panel && <Panel onClose={closePanel} />}</Suspense>
        <audio ref={audioRef} />
      </div>
    </section>
  );
};

export default AudioPlayer;
