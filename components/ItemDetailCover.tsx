import type React from 'react';
import { useItemDetailContext } from '@/contexts/ItemDetailContext';
import { useLanguage } from '@/hooks/useLanguage';
import { getArchiveThumbnailUrl } from '@/utils/imageUtils';
import { MusicNoteIcon, PauseIcon, PlayIcon } from './Icons';

const FADE = 'transition-opacity duration-300 motion-reduce:transition-none';

const showFallbackImage = (target: HTMLImageElement, identifier: string) => {
  if (target.src.includes('get-item-image.php')) {
    target.onerror = null;
    target.src = 'https://picsum.photos/300/400?grayscale';
    return;
  }
  target.src = `https://archive.org/services/get-item-image.php?identifier=${identifier}`;
};

const PlayOverlay: React.FC<{ isPlaying: boolean; onToggle: () => void }> = ({
  isPlaying,
  onToggle,
}) => {
  const { t } = useLanguage();
  const Icon = isPlaying ? PauseIcon : PlayIcon;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isPlaying ? t('common:pause') : t('common:play')}
      className="group absolute inset-0 flex items-center justify-center focus-visible:outline-none"
    >
      <span className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-black/60 text-white transition-colors group-hover:bg-black/80 group-focus-visible:ring-4 group-focus-visible:ring-accent-500">
        <Icon className="h-12 w-12" />
      </span>
    </button>
  );
};

const NowPlaying: React.FC<{ title: string }> = ({ title }) => (
  <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center bg-black/70 p-2 text-white">
    <MusicNoteIcon className="mr-2 h-5 w-5 shrink-0" />
    <span className="truncate text-sm font-semibold" title={title}>
      {title}
    </span>
  </div>
);

const CoverImage: React.FC<{ identifier: string; title: string; isHidden: boolean }> = ({
  identifier,
  title,
  isHidden,
}) => (
  <img
    src={getArchiveThumbnailUrl(identifier)}
    alt={`Cover for ${title}`}
    className={`pointer-events-none relative h-full w-full object-cover ${FADE} ${isHidden ? 'opacity-0' : 'opacity-100'}`}
    onError={(e) => showFallbackImage(e.currentTarget, identifier)}
  />
);

/** Cover image that plays the item where a playable file exists. */
export const ItemDetailCover: React.FC = () => {
  const { item, playableMedia, mediaRef, isPlaying, handlePlayPause, mediaEventListeners } =
    useItemDetailContext();
  const isVideo = playableMedia?.type === 'video';
  // A running video covers the image and brings its own controls.
  const showsVideo = isVideo && isPlaying;

  return (
    <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-gray-200 shadow-md dark:bg-gray-700">
      {isVideo && (
        <video
          ref={mediaRef as React.RefObject<HTMLVideoElement>}
          src={playableMedia.url}
          className={`absolute inset-0 h-full w-full bg-black object-contain ${FADE} ${showsVideo ? 'opacity-100' : 'invisible opacity-0'}`}
          {...mediaEventListeners}
          controls
        />
      )}
      <CoverImage identifier={item.identifier} title={item.title} isHidden={showsVideo} />
      {playableMedia && !showsVideo && (
        <PlayOverlay isPlaying={isPlaying} onToggle={handlePlayPause} />
      )}
      {!isVideo && isPlaying && <NowPlaying title={item.title} />}
    </div>
  );
};
