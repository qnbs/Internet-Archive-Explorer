import { type CSSProperties, type RefObject, useLayoutEffect, useState } from 'react';
import type { PictureSize } from '@/utils/games';

/** Scales something with a fixed size so that it fills its container without being cut off. */
export const usePictureFit = (
  containerRef: RefObject<HTMLElement | null>,
  picture: PictureSize | undefined,
): CSSProperties | undefined => {
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || !picture) return;
    const measure = () =>
      setScale(
        Math.min(container.clientWidth / picture.width, container.clientHeight / picture.height),
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef, picture]);

  return (
    picture && {
      width: `${picture.width}px`,
      height: `${picture.height}px`,
      left: '50%',
      top: '50%',
      transform: `translate(-50%, -50%) scale(${scale})`,
    }
  );
};
