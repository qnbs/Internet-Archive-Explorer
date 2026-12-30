import type React from 'react';
import { Icon } from '@/components/icons/Icon';
import { useCover } from '@/hooks/useCover';
import type { PlayableTrack } from '@/types';
import { coverAddresses, getItemImageUrl } from '@/utils/imageUtils';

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
  const cover = useCover(identifier, [
    ...coverAddresses(identifier),
    { crossOrigin: 'anonymous', src: getItemImageUrl(identifier) },
  ]);
  const boxClass = size === 'sm' ? 'h-10 w-10' : 'h-11 w-11';
  const iconClass = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  if (!cover) {
    return (
      <div
        aria-hidden="true"
        className={`flex ${boxClass} flex-shrink-0 items-center justify-center rounded-md border border-line bg-page text-soft`}
      >
        <Icon name="audio" className={iconClass} />
      </div>
    );
  }

  return (
    <img
      key={cover.src}
      {...cover}
      alt=""
      loading="lazy"
      className={`${boxClass} flex-shrink-0 rounded-md border border-line bg-page object-cover`}
    />
  );
};
