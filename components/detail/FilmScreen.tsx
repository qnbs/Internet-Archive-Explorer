import type React from 'react';
import { useEffect } from 'react';
import { Icon } from '@/components/icons/Icon';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useItemDetailContext } from '@/contexts/ItemDetailContext';
import { useLanguage } from '@/hooks/useLanguage';

/** Only after the end of a part, and never by surprise. */
const NextPart: React.FC = () => {
  const { t } = useLanguage();
  const { next, playPart } = useItemDetailContext().film;
  return (
    <>
      <p role="status" className="empty:hidden">
        {next && t('modals:details.partEnded')}
      </p>
      {next && (
        <button type="button" onClick={() => playPart(next.url)} className={SECONDARY_ACTION}>
          <Icon name="play" className="h-5 w-5" />
          {t('modals:details.nextPart', { title: next.title })}
        </button>
      )}
    </>
  );
};

/** The film, or the part of it that is on. */
export const FilmScreen: React.FC<{ isVisible: boolean; className: string }> = ({
  isVisible,
  className,
}) => {
  const { item, playableMedia, mediaRef, mediaEventListeners, film } = useItemDetailContext();
  const { part, parts, chosenCount } = film;

  // Whoever chose a part further down goes on at the film, with the eyes and with the keys.
  useEffect(() => {
    if (chosenCount === 0 || !isVisible) return;
    mediaRef.current?.focus({ preventScroll: true });
    mediaRef.current?.scrollIntoView({ block: 'nearest' });
  }, [chosenCount, isVisible, mediaRef]);

  return (
    <>
      <video
        ref={mediaRef}
        src={playableMedia?.url}
        aria-label={parts.length > 1 && part ? `${item.title}: ${part.title}` : item.title}
        className={isVisible ? className : 'hidden'}
        {...mediaEventListeners}
        controls
      />
      <NextPart />
    </>
  );
};
