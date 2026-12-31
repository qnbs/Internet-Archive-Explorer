import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useItemDetailContext } from '@/contexts/ItemDetailContext';
import { useLanguage } from '@/hooks/useLanguage';
import { useMediaProgress } from '@/hooks/useMediaProgress';
import { useMediaSession } from '@/hooks/useMediaSession';
import { useSubtitles } from '@/hooks/useSubtitles';
import { logger } from '@/utils/logger';
import type { FilmPart } from '@/utils/mediaUtils';
import type { SubtitleFile } from '@/utils/subtitles';
import { FilmOptions } from './FilmOptions';
import { FilmTextButton } from './FilmTextButton';
import { useSubtitleLabel } from './subtitleLabel';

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

const SubtitleTrack: React.FC<{ subtitles: ReturnType<typeof useSubtitles> }> = ({ subtitles }) => {
  const labelOf = useSubtitleLabel();
  const trackRef = useRef<HTMLTrackElement>(null);
  const { chosen, address, isOn, setIsOn } = subtitles;

  // Browsers leave a text switched off if it is added later.
  useEffect(() => {
    if (address && trackRef.current) trackRef.current.track.mode = isOn ? 'showing' : 'disabled';
  }, [address, isOn]);
  // The film has a menu for it as well, the only one in full screen.
  useEffect(() => {
    const element = trackRef.current;
    const tracks = element?.closest('video')?.textTracks;
    if (!address || !element || !tracks) return;
    const follow = () => setIsOn(element.track.mode === 'showing');
    tracks.addEventListener('change', follow);
    return () => tracks.removeEventListener('change', follow);
  }, [address, setIsOn]);

  if (!chosen || !address) return null;
  return (
    <track
      key={address}
      ref={trackRef}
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

const useGoToChosenPart = (
  { chosenCount }: Pick<Film, 'chosenCount'>,
  mediaRef: ReturnType<typeof useItemDetailContext>['mediaRef'],
  isVisible: boolean,
) => {
  // Whoever chose a part further down goes on at the film, with the eyes and with the keys.
  useEffect(() => {
    if (chosenCount === 0 || !isVisible) return;
    mediaRef.current?.focus({ preventScroll: true });
    mediaRef.current?.scrollIntoView({ block: 'nearest' });
  }, [chosenCount, isVisible, mediaRef]);
};

/** The film on the lock screen, with the parts around it. */
const useFilmSession = (screen: HTMLVideoElement | null) => {
  const { item, film } = useItemDetailContext();
  const { part, parts, playPart } = film;
  const index = parts.findIndex(({ url }) => url === part?.url);
  const toPart = (wanted: FilmPart | undefined) => wanted && (() => playPart(wanted.url));
  const isSeries = parts.length > 1;
  useMediaSession(
    screen,
    {
      identifier: item.identifier,
      title: isSeries && part ? part.title : item.title,
      creator: item.creator,
      album: isSeries ? item.title : '',
    },
    {
      play: () => void screen?.play().catch((e) => logger.error('Media play failed:', e)),
      pause: () => screen?.pause(),
      next: toPart(parts[index + 1]),
      previous: toPart(parts[index - 1]),
    },
  );
};

/** The film, or the part of it that is on. */
export const FilmScreen: React.FC<{ isVisible: boolean; className: string }> = ({
  isVisible,
  className,
}) => {
  const { item, mediaRef, mediaEventListeners, film } = useItemDetailContext();
  const { part, src, pickHeight } = film;
  const [screen, setScreen] = useState<HTMLVideoElement | null>(null);
  const screenRef = useCallback(
    (video: HTMLVideoElement | null) => {
      mediaRef.current = video;
      setScreen(video);
    },
    [mediaRef],
  );
  useMediaProgress(screen, item.identifier, part?.file ?? '');
  useFilmSession(screen);
  const subtitles = useSubtitles(item.identifier, part?.subtitles ?? NO_SUBTITLES);

  useGoToChosenPart(film, mediaRef, isVisible);

  return (
    <>
      <video
        ref={screenRef}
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
      {isVisible && screen && part && part.subtitles.length > 0 && (
        <FilmTextButton
          key={part.file}
          screen={screen}
          identifier={item.identifier}
          files={part.subtitles}
        />
      )}
    </>
  );
};
