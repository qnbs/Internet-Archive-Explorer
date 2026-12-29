import type React from 'react';
import { useEffect } from 'react';
import { Icon } from '@/components/icons/Icon';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useItemDetailContext } from '@/contexts/ItemDetailContext';
import { useLanguage } from '@/hooks/useLanguage';
import { useSubtitles } from '@/hooks/useSubtitles';
import type { SubtitleFile } from '@/utils/subtitles';
import { FilmOptions, useSubtitleLabel } from './FilmOptions';

type Film = ReturnType<typeof useItemDetailContext>['film'];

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

/** Shows its text at once. Browsers leave it switched off if it is added later. */
const showTrack = (element: HTMLTrackElement | null) => {
  if (element) element.track.mode = 'showing';
};

const SubtitleTrack: React.FC<{ subtitles: ReturnType<typeof useSubtitles> }> = ({ subtitles }) => {
  const labelOf = useSubtitleLabel();
  const { chosen, address } = subtitles;
  if (!chosen || !address) return null;
  return (
    <track
      key={address}
      ref={showTrack}
      kind="subtitles"
      src={address}
      srcLang={chosen.language}
      label={labelOf(chosen)}
    />
  );
};

const nameOf = (title: string, { part, parts }: Pick<Film, 'part' | 'parts'>): string =>
  part && parts.length > 1 ? `${title}: ${part.title}` : title;

const NO_SUBTITLES: readonly SubtitleFile[] = [];

/** The film, or the part of it that is on. */
export const FilmScreen: React.FC<{ isVisible: boolean; className: string }> = ({
  isVisible,
  className,
}) => {
  const { item, mediaRef, mediaEventListeners, film } = useItemDetailContext();
  const { part, src, pickHeight, chosenCount } = film;
  const subtitles = useSubtitles(item.identifier, part?.subtitles ?? NO_SUBTITLES);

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
        src={src}
        aria-label={nameOf(item.title, film)}
        className={isVisible ? className : 'hidden'}
        {...mediaEventListeners}
        controls
      >
        <SubtitleTrack subtitles={subtitles} />
      </video>
      <NextPart />
      {isVisible && part && (
        <FilmOptions part={part} src={src} onHeight={pickHeight} subtitles={subtitles} />
      )}
    </>
  );
};
