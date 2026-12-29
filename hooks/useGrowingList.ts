import { useCallback, useState } from 'react';
import { useInfiniteScroll } from './useInfiniteScroll';

const STEP = 100;

/**
 * Shows a long list bit by bit, so that a large library stays quick. Put `endRef` on something
 * behind the shown part, and give the list a `key`, so that another search starts at the top. Without an `IntersectionObserver` everything is shown.
 */
export const useGrowingList = <Entry>(entries: readonly Entry[]) => {
  const [count, setCount] = useState(STEP);
  const isAll = typeof IntersectionObserver === 'undefined' || count >= entries.length;
  const showMore = useCallback(() => setCount((shown) => shown + STEP), []);
  const endRef = useInfiniteScroll({
    onLoadMore: showMore,
    isLoading: false,
    hasMore: !isAll,
    rootMargin: '800px',
  });
  return { shown: isAll ? entries : entries.slice(0, count), isAll, endRef };
};
