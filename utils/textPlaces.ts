import type { Stretch } from './spokenText';

const textNodes = (root: Node): Text[] => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  return nodes;
};

/** A stretch of the text that an element shows, also if marks divide it. */
export const rangeOf = (root: Node, { start, end }: Stretch): Range | null => {
  const range = document.createRange();
  let before = 0;
  let hasStart = false;
  for (const node of textNodes(root)) {
    const after = before + node.length;
    if (!hasStart && start < after) {
      range.setStart(node, start - before);
      hasStart = true;
    }
    if (hasStart && end <= after) {
      range.setEnd(node, end - before);
      return range;
    }
    before = after;
  }
  return null;
};

const placeOf = (root: Node, container: Node, offset: number): number | null => {
  if (!root.contains(container)) return null;
  const range = document.createRange();
  range.setStart(root, 0);
  range.setEnd(container, offset);
  return range.toString().length;
};

/** Where the text begins that somebody has selected. */
const selectedPlace = (root: Node): number | null => {
  const selection = window.getSelection();
  // Without any selection it counts as collapsed.
  if (!selection || selection.isCollapsed) return null;
  const { startContainer, startOffset } = selection.getRangeAt(0);
  return placeOf(root, startContainer, startOffset);
};

type WithOlderName = Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null };

const caretAt = (x: number, y: number): { node: Node; offset: number } | null => {
  const position = document.caretPositionFromPoint?.(x, y);
  if (position) return { node: position.offsetNode, offset: position.offset };
  const range = (document as WithOlderName).caretRangeFromPoint?.(x, y);
  return range ? { node: range.startContainer, offset: range.startOffset } : null;
};

/** Where a text can be read while it is scrolled. */
interface Frame {
  top: number;
  bottom: number;
  scroller: Element;
}

/** The box of a text, or what the bars at the top and bottom leave of the page. */
const frameOf = (box: HTMLElement | null): Frame => {
  if (!box) {
    return { top: 120, bottom: window.innerHeight * 0.7, scroller: document.documentElement };
  }
  const { top, bottom } = box.getBoundingClientRect();
  return { top, bottom, scroller: box };
};

/** The place of the text in the first line in sight. */
const visiblePlace = (root: HTMLElement, { top }: Frame): number | null => {
  const shown = root.getBoundingClientRect();
  if (shown.top >= top) return 0;
  const caret = caretAt(shown.left + 2, top + 12);
  return caret && placeOf(root, caret.node, caret.offset);
};

/** Where somebody wants to listen: at the selected words, or else at the first line in sight. */
export const placeToStart = (root: HTMLElement, box: HTMLElement | null): number =>
  selectedPlace(root) ?? visiblePlace(root, frameOf(box)) ?? 0;

const NAME = 'read-aloud';

/** Marks what is read right now. Browsers that do not know this only scroll along. */
export const markRange = (range: Range | null): void => {
  if (typeof Highlight === 'undefined' || !CSS.highlights) return;
  if (range) CSS.highlights.set(NAME, new Highlight(range));
  else CSS.highlights.delete(NAME);
};

/** Scrolls the box, or else the page, only if the range is not in sight. */
export const keepInSight = (range: Range, box: HTMLElement | null): void => {
  const shown = range.getBoundingClientRect();
  const { top, bottom, scroller } = frameOf(box);
  if (shown.top >= top && shown.bottom <= bottom) return;
  scroller.scrollBy({ top: shown.top - top - (bottom - top) / 4, behavior: 'instant' });
};
