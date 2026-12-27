import { useAtomValue, useSetAtom } from 'jotai';
import { Trash2, X } from 'lucide-react';
import type React from 'react';
import { useEffect, useRef } from 'react';
import { Icon } from '@/components/icons/Icon';
import { useLanguage } from '@/hooks/useLanguage';
import { useModalFocusTrap } from '@/hooks/useModalFocusTrap';
import {
  clearPlaylistAtom,
  currentTrackIndexAtom,
  playlistAtom,
  playTrackAtIndexAtom,
  removeFromPlaylistAtom,
} from '@/store/audioPlayer';
import type { PlayableTrack } from '@/types';
import { formatTrackSubtitle, TrackArtwork } from './TrackArtwork';

interface PlaylistPanelProps {
  onClose: () => void;
}

interface PlaylistRowProps {
  track: PlayableTrack;
  index: number;
  isCurrent: boolean;
  onPlay: (index: number) => void;
  onRemove: (index: number) => void;
}

const PlaylistItemRow: React.FC<PlaylistRowProps> = ({
  track,
  index,
  isCurrent,
  onPlay,
  onRemove,
}) => {
  const { t } = useLanguage();
  const displayTitle = track.trackTitle || track.title;
  const subtitle = formatTrackSubtitle(track);
  const rowTone = isCurrent ? 'bg-accent-500/15 ring-1 ring-accent-500/30' : 'hover:bg-page';
  const titleTone = isCurrent ? 'text-link' : 'text-ink';

  return (
    <li
      id={`playlist-item-${index}`}
      aria-current={isCurrent ? 'true' : undefined}
      className={`flex items-center gap-2.5 rounded-lg p-2 ${rowTone}`}
    >
      <TrackArtwork key={track.identifier} identifier={track.identifier} size="sm" />
      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm font-semibold ${titleTone}`}>{displayTitle}</p>
        {subtitle && <p className="truncate text-xs text-soft">{subtitle}</p>}
      </div>
      <div className="flex flex-shrink-0 items-center gap-1">
        {!isCurrent && (
          <button
            type="button"
            onClick={() => onPlay(index)}
            aria-label={t('audiothek:player.playTrack', { title: displayTitle })}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-ink hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
          >
            <Icon name="play" className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => onRemove(index)}
          aria-label={t('audiothek:player.removeTrack', { title: displayTitle })}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-soft hover:bg-raised hover:text-ink focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
};

export const PlaylistPanel: React.FC<PlaylistPanelProps> = ({ onClose }) => {
  const { t } = useLanguage();
  const panelRef = useRef<HTMLDivElement>(null);
  const playlist = useAtomValue(playlistAtom);
  const currentIndex = useAtomValue(currentTrackIndexAtom);
  const playTrackAtIndex = useSetAtom(playTrackAtIndexAtom);
  const removeFromPlaylist = useSetAtom(removeFromPlaylistAtom);
  const clearPlaylist = useSetAtom(clearPlaylistAtom);

  useModalFocusTrap({ modalRef: panelRef, isOpen: true, onClose });

  useEffect(() => {
    const currentItem = document.getElementById(`playlist-item-${currentIndex}`);
    currentItem?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [currentIndex]);

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label={t('audiothek:player.playlist')}
      className="absolute bottom-full right-2 sm:right-4 mb-2 flex max-h-[50dvh] w-[min(22rem,calc(100vw-1rem))] flex-col rounded-xl border border-line bg-raised text-ink shadow-dialog animate-fade-in-left motion-reduce:animate-none"
    >
      <header className="flex flex-shrink-0 items-center justify-between gap-2 border-b border-line px-3 py-2">
        <div className="min-w-0">
          <h3 className="truncate font-bold text-ink">{t('audiothek:player.playlist')}</h3>
          <p className="text-xs text-soft">
            {t('audiothek:player.trackCount', { count: playlist.length })}
          </p>
        </div>
        <div className="flex flex-shrink-0 items-center gap-1">
          {playlist.length > 0 && (
            <button
              type="button"
              onClick={clearPlaylist}
              aria-label={t('audiothek:player.clearPlaylistLabel')}
              className="min-h-11 rounded-md px-2.5 text-xs font-semibold text-soft hover:bg-page hover:text-ink focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
            >
              {t('audiothek:player.clearPlaylist')}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={t('audiothek:player.closePlaylist')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-soft hover:bg-page hover:text-ink focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </header>
      <div className="flex-1 overflow-y-auto p-2">
        {playlist.length === 0 ? (
          <p className="p-8 text-center text-sm text-soft">{t('audiothek:player.emptyPlaylist')}</p>
        ) : (
          <ul className="space-y-1">
            {playlist.map((track, index) => (
              <PlaylistItemRow
                key={`${track.identifier}-${track.playableUrl}-${index}`}
                track={track}
                index={index}
                isCurrent={index === currentIndex}
                onPlay={playTrackAtIndex}
                onRemove={removeFromPlaylist}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
