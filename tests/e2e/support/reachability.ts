import type { Locator } from '@playwright/test';

/**
 * Lists every control and text inside `root` that a user cannot bring into view.
 *
 * Each leaf is scrolled into view, then containers a user cannot scroll
 * (`overflow: hidden | clip`) are put back to 0. Whatever is still outside the
 * viewport, clipped, or covered by another element is unreachable.
 */
export const findUnreachable = (root: Locator, timeout?: number): Promise<string[]> =>
  root.evaluate(
    (container) => {
      const CONTROLS = 'a[href], button, input, select, textarea, iframe, summary';

      const isRendered = (el: Element) => {
        const { width, height } = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        const isScreenReaderOnly = width <= 1 || height <= 1;
        return !isScreenReaderOnly && style.visibility !== 'hidden' && style.display !== 'none';
      };

      const hasOwnText = (el: Element) =>
        [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());

      const undoImpossibleScrolling = (el: Element) => {
        for (let node = el.parentElement; node; node = node.parentElement) {
          const { overflowY } = getComputedStyle(node);
          if (overflowY === 'hidden' || overflowY === 'clip') node.scrollTop = 0;
          if (node === container) break;
        }
      };

      const isHit = (el: Element) => {
        const rect = el.getBoundingClientRect();
        const top = Math.max(rect.top, 0);
        const bottom = Math.min(rect.bottom, window.innerHeight);
        const left = Math.max(rect.left, 0);
        const right = Math.min(rect.right, window.innerWidth);
        const needed = Math.min(rect.height, 24);
        if (bottom - top < needed - 1 || right - left < Math.min(rect.width, 8) - 1) return false;
        const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
        return !!hit && (el.contains(hit) || hit.contains(el));
      };

      return [...container.querySelectorAll('*')]
        .filter((el) => (el.matches(CONTROLS) || hasOwnText(el)) && isRendered(el))
        .filter((el) => {
          el.scrollIntoView({ block: 'center', inline: 'nearest' });
          undoImpossibleScrolling(el);
          return !isHit(el);
        })
        .map((el) => {
          const label = el.getAttribute('aria-label') ?? el.textContent ?? '';
          return `${el.tagName.toLowerCase()} "${label.trim().slice(0, 50)}"`;
        });
    },
    undefined,
    { timeout },
  );
