import { useAtomValue } from 'jotai';
import { useEffect } from 'react';
import { openLinksInSameTabAtom } from '@/store/settings';
import { leavePage } from '@/utils/leavePage';

const isPlainClick = ({ button, ctrlKey, metaKey, shiftKey, altKey }: MouseEvent) =>
  button === 0 && !ctrlKey && !metaKey && !shiftKey && !altKey;

const findOutsideLink = (target: EventTarget | null): HTMLAnchorElement | null => {
  const link = target instanceof Element ? target.closest('a') : null;
  if (link?.target !== '_blank' || link.hasAttribute('download')) return null;
  const isOutside = /^https?:$/.test(link.protocol) && link.origin !== window.location.origin;
  return isOutside ? link : null;
};

/** Links to other websites open in a new tab. Whoever prefers it stays in the same one. */
export const useLinkTarget = (): void => {
  const isSameTab = useAtomValue(openLinksInSameTabAtom);
  useEffect(() => {
    if (!isSameTab) return;
    const follow = (event: MouseEvent) => {
      if (!isPlainClick(event)) return;
      const link = findOutsideLink(event.target);
      if (!link) return;
      event.preventDefault();
      leavePage(() => window.location.assign(link.href));
    };
    // On the way down, because dialogs keep clicks from getting back up to the document.
    document.addEventListener('click', follow, true);
    return () => document.removeEventListener('click', follow, true);
  }, [isSameTab]);
};
