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

/** The place of the text at the upper edge of the box it is scrolled in. */
const visiblePlace = (root: HTMLElement, box: HTMLElement): number | null => {
  if (box.scrollTop <= 0) return 0;
  const { top } = box.getBoundingClientRect();
  const caret = caretAt(root.getBoundingClientRect().left + 2, top + 12);
  return caret && placeOf(root, caret.node, caret.offset);
};

/** Where somebody wants to listen: at the selected words, or else at the first line in sight. */
export const placeToStart = (root: HTMLElement, box: HTMLElement): number =>
  selectedPlace(root) ?? visiblePlace(root, box) ?? 0;

const NAME = 'read-aloud';

/** Marks what is read right now. Browsers that do not know this only scroll along. */
export const markRange = (range: Range | null): void => {
  if (typeof Highlight === 'undefined' || !CSS.highlights) return;
  if (range) CSS.highlights.set(NAME, new Highlight(range));
  else CSS.highlights.delete(NAME);
};

/** Scrolls the box only if the range is not in sight. */
export const keepInSight = (range: Range, box: HTMLElement): void => {
  const shown = range.getBoundingClientRect();
  const { top, bottom, height } = box.getBoundingClientRect();
  if (shown.top >= top && shown.bottom <= bottom) return;
  box.scrollBy({ top: shown.top - top - height / 4, behavior: 'instant' });
};
