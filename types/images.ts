import type React from 'react';
import type { ArchiveItemSummary, ArchiveMetadata } from './archive';

/** What a picture shows, no matter who made it, when and where. */
export interface Motif {
  /** Part of the translation key. */
  key: string;
  query: string;
  /** Plain words to go on searching with. */
  words: string;
}

/** What the holder of a picture says about its rights. */
export interface RightsNote {
  text: string;
  links: string[];
}

export interface ImageCreditProps {
  record: ArchiveMetadata;
}

export interface Point {
  x: number;
  y: number;
}

/** How a picture is shown: enlarged, turned and moved. */
export interface ImageView {
  zoom: number;
  rotation: number;
  offset: Point;
}

export type PanDirection = 'left' | 'right' | 'up' | 'down';

export interface ImageViewer extends ImageView {
  announcement: { id: number; text: string };
  stageRef: React.RefObject<HTMLDivElement | null>;
  zoomIn: () => void;
  zoomOut: () => void;
  rotateCW: () => void;
  rotateCCW: () => void;
  reset: () => void;
  pan: (direction: PanDirection) => void;
  pointerHandlers: {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerCancel: (e: React.PointerEvent<HTMLDivElement>) => void;
  };
}

/** What the keyboard needs of a picture. */
export type ImageKeyTarget = Pick<
  ImageViewer,
  'zoom' | 'zoomIn' | 'zoomOut' | 'rotateCW' | 'rotateCCW' | 'reset' | 'pan'
>;

export interface CompareImagesProps {
  title: string;
  /** At least two. */
  items: readonly ArchiveItemSummary[];
  onClose: () => void;
}

/** One of the two pictures next to each other. */
export interface ComparedImageProps {
  label: string;
  item: ArchiveItemSummary;
  items: readonly ArchiveItemSummary[];
  viewer: ImageViewer;
  isSilent: boolean;
  onPick: (identifier: string) => void;
}
