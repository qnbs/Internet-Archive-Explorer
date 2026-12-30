import { useEffect, useRef, useState } from 'react';
import type { FilmPart } from '@/utils/mediaUtils';

interface Place {
  url: string;
  time: number;
  speed: number;
  isPlaying: boolean;
}

const placeOf = ({ currentTime, playbackRate, paused }: HTMLVideoElement, url: string): Place => ({
  url,
  time: currentTime,
  speed: playbackRate,
  isPlaying: !paused,
});

const goTo = (media: HTMLVideoElement | null, place: Place | null) => {
  if (!media || !place) return;
  // A jump to the beginning would look as if somebody had chosen it.
  if (place.time > 0) media.currentTime = place.time;
  media.playbackRate = place.speed;
};

const urlOfHeight = (part: FilmPart | undefined, height: number | null): string | undefined =>
  part?.versions.find((version) => version.height === height)?.url;

/** Another size of the same film goes on at the same place. */
export const useFilmVersion = (
  part: FilmPart | undefined,
  mediaRef: { current: HTMLVideoElement | null },
  start: () => void,
) => {
  const [height, setHeight] = useState<number | null>(null);
  const place = useRef<Place | null>(null);
  // Not every part has the same sizes.
  const src = urlOfHeight(part, height) ?? part?.url;

  const pickHeight = (next: number) => {
    const url = urlOfHeight(part, next);
    if (!url || url === src) return;
    // While a size is still loading, the element knows neither place nor speed.
    if (place.current) place.current = { ...place.current, url };
    else if (mediaRef.current) place.current = placeOf(mediaRef.current, url);
    setHeight(next);
  };
  // At once, so that nobody takes the time of loading for a pause.
  useEffect(() => {
    if (place.current?.url !== src) place.current = null;
    if (place.current?.isPlaying) start();
  }, [src, start]);
  // The place can only be set when the file is known.
  const goOnAtPlace = () => {
    goTo(mediaRef.current, place.current);
    place.current = null;
  };
  return { src, pickHeight, goOnAtPlace };
};
