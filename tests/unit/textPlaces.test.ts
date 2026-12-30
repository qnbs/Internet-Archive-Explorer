import { afterEach, describe, expect, it, vi } from 'vitest';
import { keepInSight } from '@/utils/textPlaces';

/** A page 800 px high, whose bars and text lie where the test puts them. */
const pageWith = (bars: [side: 'top' | 'bottom', top: number, height: number][]) => {
  vi.stubGlobal('innerHeight', 800);
  document.body.replaceChildren(
    ...bars.map(([side, top, height]) => {
      const bar = document.createElement('div');
      bar.dataset.covers = side;
      bar.getBoundingClientRect = () => new DOMRect(0, top, 400, height);
      return bar;
    }),
  );
};

/** Returns how far the page was scrolled until the line was in sight. */
const scrolledFor = (lineTop: number, height = 25): number => {
  let scrolled = 0;
  document.documentElement.scrollBy = ((options: ScrollToOptions) => {
    scrolled += options.top ?? 0;
  }) as typeof document.documentElement.scrollBy;
  const line = { getBoundingClientRect: () => new DOMRect(0, lineTop - scrolled, 400, height) };
  keepInSight(line as Range, null);
  return scrolled;
};

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe('keeping the line in sight that is read aloud', () => {
  it('leaves the page alone if the line is between the bars', () => {
    pageWith([
      ['top', 0, 56],
      ['bottom', 736, 64],
    ]);
    expect(scrolledFor(60)).toBe(0);
    expect(scrolledFor(710)).toBe(0);
  });

  it('scrolls if a bar covers the line', () => {
    pageWith([
      ['top', 0, 56],
      ['top', 56, 134],
      ['bottom', 640, 96],
      ['bottom', 736, 64],
    ]);
    expect(scrolledFor(130)).toBeLessThan(0);
    expect(scrolledFor(630)).toBeGreaterThan(0);
  });

  it('shows a tall sentence whole, or its beginning if it does not fit', () => {
    pageWith([
      ['top', 0, 56],
      ['bottom', 156, 64],
    ]);
    expect(600 - scrolledFor(600, 90) + 90).toBeLessThanOrEqual(156);
    expect(600 - scrolledFor(600, 300)).toBe(56);
  });

  it('takes no notice of bars that are hidden or not at their place yet', () => {
    pageWith([
      ['top', 0, 56],
      ['top', 300, 134],
      ['bottom', 0, 0],
    ]);
    expect(scrolledFor(60)).toBe(0);
    expect(scrolledFor(770)).toBe(0);
  });
});
