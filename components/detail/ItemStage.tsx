import type React from 'react';
import { useEffect, useState } from 'react';
import { PlayerTimeline, PlayerVolume } from '@/components/audiothek/PlayerControls';
import { Cover } from '@/components/shelf/Cover';
import { useItemDetailContext } from '@/contexts/ItemDetailContext';
import { FilmScreen } from './FilmScreen';

const FRAME = 'aspect-video max-h-[46dvh] w-full rounded-lg bg-brand-ink';

/**
 * The find itself: its cover, and after the start the film, or the line of the player.
 * They stay after a pause, so one can go on from the same place.
 */
export const ItemStage: React.FC = () => {
  const { item, playableMedia, isPlaying, isInPlayer, handlePlayPause } = useItemDetailContext();
  // Remembers the find, because the next one has not started yet.
  const [startedId, setStartedId] = useState<string | null>(null);
  useEffect(() => {
    if (isPlaying) setStartedId(item.identifier);
  }, [isPlaying, item.identifier]);

  const cover = <Cover item={item} isWhole className={FRAME} />;
  if (!playableMedia) return cover;

  const isVideo = playableMedia.type === 'video';
  const isOnScreen = isVideo && startedId === item.identifier;
  return (
    <div className="space-y-3">
      {isVideo && <FilmScreen isVisible={isOnScreen} className={FRAME} />}
      {!isOnScreen && (
        // A shortcut for pointers. The button below does the same and has a name.
        <div onClick={handlePlayPause} role="presentation" className="cursor-pointer">
          {cover}
        </div>
      )}
      {isInPlayer && (
        <div className="flex flex-wrap items-center gap-x-4">
          <PlayerTimeline className="min-w-48 flex-1" />
          <PlayerVolume />
        </div>
      )}
    </div>
  );
};
