import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';

const ZOOM_SENSITIVITY = 0.001;
const ZOOM_STEP = 1.2;
const MAX_ZOOM = 10;
const MIN_ZOOM = 0.5;

/** How far one step moves an enlarged picture, in pixels. */
const PAN_STEP = 60;

/** Like scrolling: the view goes there, so the picture goes the other way. */
const PAN = {
  left: { x: PAN_STEP, y: 0, said: 'common:imageViewer.movedLeft' },
  right: { x: -PAN_STEP, y: 0, said: 'common:imageViewer.movedRight' },
  up: { x: 0, y: PAN_STEP, said: 'common:imageViewer.movedUp' },
  down: { x: 0, y: -PAN_STEP, said: 'common:imageViewer.movedDown' },
} as const;

interface Point {
  x: number;
  y: number;
}

interface ViewState {
  zoom: number;
  rotation: number;
  offset: Point;
}

const INITIAL_VIEW: ViewState = { zoom: 1, rotation: 0, offset: { x: 0, y: 0 } };

const clampZoom = (zoom: number): number => Math.min(Math.max(zoom, MIN_ZOOM), MAX_ZOOM);

const distance = ([a, b]: Point[]): number => Math.hypot(a.x - b.x, a.y - b.y);

const midpoint = ([a, b]: Point[]): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** Zooms while the image point below `anchor` stays where it is. */
const zoomAround = (view: ViewState, nextZoom: number, anchor: Point): ViewState => {
  const zoom = clampZoom(nextZoom);
  const ratio = zoom / view.zoom;
  return {
    ...view,
    zoom,
    offset: {
      x: anchor.x - (anchor.x - view.offset.x) * ratio,
      y: anchor.y - (anchor.y - view.offset.y) * ratio,
    },
  };
};

export interface ImageViewer extends ViewState {
  announcement: string;
  stageRef: React.RefObject<HTMLDivElement | null>;
  zoomIn: () => void;
  zoomOut: () => void;
  rotateCW: () => void;
  rotateCCW: () => void;
  reset: () => void;
  pan: (direction: keyof typeof PAN) => void;
  pointerHandlers: {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerCancel: (e: React.PointerEvent<HTMLDivElement>) => void;
  };
}

/** Zoom, rotation and dragging of an image with mouse, wheel, touch and buttons. */
export const useImageViewer = (): ImageViewer => {
  const { t } = useLanguage();
  const [view, setView] = useState(INITIAL_VIEW);
  const [announcement, setAnnouncement] = useState('');
  const stageRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());

  const zoomBy = useCallback(
    (factor: number) => {
      const next = zoomAround(view, view.zoom * factor, { x: 0, y: 0 });
      setView(next);
      setAnnouncement(t('common:imageViewer.zoomed', { percent: Math.round(next.zoom * 100) }));
    },
    [view, t],
  );

  const rotateBy = useCallback(
    (degrees: number) => {
      const rotation = (view.rotation + degrees + 360) % 360;
      setView({ ...view, rotation });
      setAnnouncement(t('common:imageViewer.rotated', { degrees: rotation }));
    },
    [view, t],
  );

  const zoomIn = useCallback(() => zoomBy(ZOOM_STEP), [zoomBy]);
  const zoomOut = useCallback(() => zoomBy(1 / ZOOM_STEP), [zoomBy]);
  const rotateCW = useCallback(() => rotateBy(90), [rotateBy]);
  const rotateCCW = useCallback(() => rotateBy(-90), [rotateBy]);
  const reset = useCallback(() => {
    setView(INITIAL_VIEW);
    setAnnouncement(t('common:imageViewer.wasReset'));
  }, [t]);
  const moveBy = useCallback(
    (x: number, y: number) =>
      setView((prev) => ({ ...prev, offset: { x: prev.offset.x + x, y: prev.offset.y + y } })),
    [],
  );

  const pan = useCallback(
    (direction: keyof typeof PAN) => {
      const { x, y, said } = PAN[direction];
      moveBy(x, y);
      setAnnouncement(t(said));
    },
    [moveBy, t],
  );

  /** Position relative to the center of the stage, which is the origin of all transforms. */
  const toStagePoint = useCallback((e: { clientX: number; clientY: number }): Point => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: e.clientX - rect.left - rect.width / 2,
      y: e.clientY - rect.top - rect.height / 2,
    };
  }, []);

  // React registers wheel listeners as passive, where preventDefault has no effect.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const anchor = toStagePoint(e);
      setView((prev) => zoomAround(prev, prev.zoom * (1 - e.deltaY * ZOOM_SENSITIVITY), anchor));
    };
    stage.addEventListener('wheel', handleWheel, { passive: false });
    return () => stage.removeEventListener('wheel', handleWheel);
  }, [toStagePoint]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      // Buttons on top of the image keep their click.
      if ((e.target as Element).closest('button')) return;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      pointers.current.set(e.pointerId, toStagePoint(e));
    },
    [toStagePoint],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const before = [...pointers.current.values()];
      const previous = pointers.current.get(e.pointerId);
      if (!previous) return;
      const current = toStagePoint(e);
      pointers.current.set(e.pointerId, current);

      if (before.length === 2) {
        const after = [...pointers.current.values()];
        const factor = distance(after) / Math.max(distance(before), 1);
        setView((prev) => zoomAround(prev, prev.zoom * factor, midpoint(after)));
        return;
      }
      moveBy(current.x - previous.x, current.y - previous.y);
    },
    [toStagePoint, moveBy],
  );

  const onPointerEnd = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
  }, []);

  return useMemo(
    () => ({
      ...view,
      announcement,
      stageRef,
      zoomIn,
      zoomOut,
      rotateCW,
      rotateCCW,
      reset,
      pan,
      pointerHandlers: {
        onPointerDown,
        onPointerMove,
        onPointerUp: onPointerEnd,
        onPointerCancel: onPointerEnd,
      },
    }),
    [
      view,
      announcement,
      zoomIn,
      zoomOut,
      rotateCW,
      rotateCCW,
      reset,
      pan,
      onPointerDown,
      onPointerMove,
      onPointerEnd,
    ],
  );
};
