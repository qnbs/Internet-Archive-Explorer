import type React from 'react';
import { useEffect, useState } from 'react';
import { Cover } from '@/components/shelf/Cover';
import { useItemDetailContext } from '@/contexts/ItemDetailContext';

const FRAME = 'aspect-video max-h-[46dvh] w-full rounded-lg bg-brand-ink';

/**
 * The find itself: its cover, and after the start the film or the audio controls.
 * They stay after a pause, so one can go on from the same place.
 */
export const ItemStage: React.FC = () => {
  const { item, playableMedia, mediaRef, isPlaying, handlePlayPause, mediaEventListeners } =
    useItemDetailContext();
  // Remembers the file, because the next one has not started yet.
  const [startedUrl, setStartedUrl] = useState<string | null>(null);
  const url = playableMedia?.url;
  useEffect(() => {
    if (isPlaying && url) setStartedUrl(url);
  }, [isPlaying, url]);
  const hasStarted = !!url && startedUrl === url;

  const cover = <Cover item={item} isWhole className={FRAME} />;
  if (!playableMedia) return cover;

  const isVideo = playableMedia.type === 'video';
  return (
    <div className="space-y-3">
      {isVideo && (
        <video
          ref={mediaRef as React.RefObject<HTMLVideoElement>}
          src={playableMedia.url}
          aria-label={item.title}
          className={hasStarted ? FRAME : 'hidden'}
          {...mediaEventListeners}
          controls
        />
      )}
      {!(isVideo && hasStarted) && (
        // A shortcut for pointers. The button below does the same and has a name.
        <div onClick={handlePlayPause} role="presentation" className="cursor-pointer">
          {cover}
        </div>
      )}
      {!isVideo && (
        <audio
          ref={mediaRef as React.RefObject<HTMLAudioElement>}
          src={playableMedia.url}
          aria-label={item.title}
          className={hasStarted ? 'w-full' : 'hidden'}
          {...mediaEventListeners}
          controls
        />
      )}
    </div>
  );
};
