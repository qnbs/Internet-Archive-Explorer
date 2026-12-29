import type React from 'react';
import { useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import type { PlayableTrack } from '@/types';
import { getArchiveThumbnailUrl, isArchiveTemple } from '@/utils/imageUtils';

export const formatTrackCreator = (creator: PlayableTrack['creator']): string =>
  Array.isArray(creator) ? creator.join(', ') : (creator ?? '');

export const formatTrackSubtitle = (track: PlayableTrack): string => {
  const creator = formatTrackCreator(track.creator);
  if (!track.trackTitle || track.trackTitle === track.title) return creator;
  return creator ? `${track.title} · ${creator}` : track.title;
};

interface TrackArtworkProps {
  identifier: string;
  size?: 'sm' | 'md';
}

export const TrackArtwork: React.FC<TrackArtworkProps> = ({ identifier, size = 'md' }) => {
  const [stage, setStage] = useState<'primary' | 'fallback' | 'missing'>('primary');
  const boxClass = size === 'sm' ? 'h-10 w-10' : 'h-11 w-11';
  const iconClass = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  if (stage === 'missing') {
    return (
      <div
        aria-hidden="true"
        className={`flex ${boxClass} flex-shrink-0 items-center justify-center rounded-md border border-line bg-page text-soft`}
      >
        <Icon name="audio" className={iconClass} />
      </div>
    );
  }

  const src =
    stage === 'primary'
      ? getArchiveThumbnailUrl(identifier)
      : `https://archive.org/services/get-item-image.php?identifier=${encodeURIComponent(identifier)}`;

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      className={`${boxClass} flex-shrink-0 rounded-md border border-line bg-page object-cover`}
      onLoad={({ currentTarget }) => isArchiveTemple(currentTarget) && setStage('missing')}
      onError={() => setStage((prev) => (prev === 'primary' ? 'fallback' : 'missing'))}
    />
  );
};
