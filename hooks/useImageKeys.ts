import { useEffect } from 'react';
import type { ImageViewer } from '@/hooks/useImageViewer';

type Viewer = Pick<
  ImageViewer,
  'zoom' | 'zoomIn' | 'zoomOut' | 'rotateCW' | 'rotateCCW' | 'reset' | 'pan'
>;

const actionFor = (key: string, viewer: Viewer): (() => void) | undefined => {
  const actions: Record<string, () => void> = {
    '+': viewer.zoomIn,
    '=': viewer.zoomIn,
    '-': viewer.zoomOut,
    r: viewer.rotateCW,
    R: viewer.rotateCCW,
    '0': viewer.reset,
  };
  // Until a picture is enlarged there is nothing to move, and the arrows scroll the dialog.
  if (viewer.zoom > 1) {
    Object.assign(actions, {
      ArrowLeft: () => viewer.pan('left'),
      ArrowRight: () => viewer.pan('right'),
      ArrowUp: () => viewer.pan('up'),
      ArrowDown: () => viewer.pan('down'),
    });
  }
  return actions[key];
};

/** A shortcut of the browser, or typing in a field or a choice on top. */
const belongsElsewhere = ({ ctrlKey, metaKey, altKey, target }: KeyboardEvent): boolean =>
  [ctrlKey, metaKey, altKey].some(Boolean) ||
  (target instanceof Element && !!target.closest('input, textarea, [data-choice-layer]'));

/** Lets the keyboard do what the mouse can. */
export const useImageKeys = (viewers: readonly Viewer[]): void => {
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (belongsElsewhere(event)) return;
      const actions = viewers.flatMap((viewer) => actionFor(event.key, viewer) ?? []);
      if (actions.length === 0) return;
      event.preventDefault();
      for (const act of actions) act();
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [viewers]);
};
