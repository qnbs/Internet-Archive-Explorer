import { useEffect, useState } from 'react';

const TOLERANCE = 5;

/** Knows in which direction a sideways row can scroll and moves it by most of its width. */
export const useScrollRow = () => {
  const [row, setRow] = useState<HTMLElement | null>(null);
  const [canScrollBack, setCanScrollBack] = useState(false);
  const [canScrollOn, setCanScrollOn] = useState(false);

  useEffect(() => {
    const update = () => {
      setCanScrollBack(!!row && row.scrollLeft > TOLERANCE);
      setCanScrollOn(!!row && row.scrollLeft < row.scrollWidth - row.clientWidth - TOLERANCE);
    };
    update();
    if (!row) return;
    const contentObserver = new MutationObserver(update);
    contentObserver.observe(row, { childList: true });
    row.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      contentObserver.disconnect();
      row.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [row]);

  const scroll = (direction: 1 | -1) => {
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    row?.scrollBy({
      left: direction * (row?.clientWidth ?? 0) * 0.8,
      behavior: isStill ? 'auto' : 'smooth',
    });
  };

  return { rowRef: setRow, canScrollBack, canScrollOn, scroll };
};
