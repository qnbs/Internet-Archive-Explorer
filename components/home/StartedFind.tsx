import { useAtomValue, useSetAtom } from 'jotai';
import { Pause, X } from 'lucide-react';
import type React from 'react';
import { Icon } from '@/components/icons/Icon';
import { FindCard, WIDTHS } from '@/components/shelf/FindCard';
import { kindOf } from '@/components/shelf/finds';
import { ROW_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import type { StartedFind as Find } from '@/hooks/useStartedFinds';
import { selectItemAtom } from '@/store/app';
import {
  currentTrackAtom,
  isPlayingAtom,
  pausePlayerAtom,
  playItemAtom,
} from '@/store/audioPlayer';
import { filmToStartAtom } from '@/store/progress';
import { formatTime } from '@/utils/audioUtils';

/** Recordings go on right there, films in their details. */
const useGoOn = ({ item, files }: Find) => {
  const track = useAtomValue(currentTrackAtom);
  const isPlaying = useAtomValue(isPlayingAtom) && track?.identifier === item.identifier;
  const play = useSetAtom(playItemAtom);
  const pause = useSetAtom(pausePlayerAtom);
  const open = useSetAtom(selectItemAtom);
  const setFilmToStart = useSetAtom(filmToStartAtom);
  const goOn = () => {
    if (kindOf(item) !== 'film') {
      void play(item, files);
      return;
    }
    setFilmToStart(item.identifier);
    open(item);
  };
  return { isPlaying, press: isPlaying ? pause : goOn };
};

const HowFar: React.FC<{ find: Find }> = ({ find: { part, progress } }) => {
  const { t } = useLanguage();
  const ratio = progress ? progress.position / progress.length : 0;
  const left =
    progress && t('explorer:goOn.left', { time: formatTime(progress.length - progress.position) });
  return (
    <>
      <div
        role="progressbar"
        aria-label={t('explorer:goOn.progress')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(100 * ratio)}
        aria-valuetext={[part, left].filter(Boolean).join(', ')}
        className="overflow-hidden rounded-full bg-line"
      >
        <div className="h-1.5 origin-left bg-board" style={{ transform: `scaleX(${ratio})` }} />
      </div>
      <p className="mt-1 text-sm text-soft">
        {part && <span className="line-clamp-2 [overflow-wrap:anywhere]">{part}</span>}
        {left && <span className="block tabular-nums">{left}</span>}
      </p>
    </>
  );
};

/** A find that somebody has begun, with how far that is. */
export const StartedFind: React.FC<{ find: Find; onRemove: () => void }> = ({ find, onRemove }) => {
  const { t } = useLanguage();
  const { isPlaying, press } = useGoOn(find);
  const { item } = find;
  const label = t(isPlaying ? 'common:pause' : 'explorer:goOn.title');
  return (
    <div className="flex h-full flex-col">
      <div className="flex-1">
        <FindCard item={item} />
      </div>
      <div className={`box-content px-2 pt-2 ${WIDTHS[kindOf(item)]}`}>
        <HowFar find={find} />
      </div>
      <div className="flex justify-between px-1">
        <button
          type="button"
          onClick={press}
          aria-label={`${label}: ${item.title}`}
          className={ROW_ACTION}
        >
          {isPlaying ? (
            <Pause className="h-5 w-5" fill="currentColor" aria-hidden />
          ) : (
            <Icon name="play" className="h-5 w-5" />
          )}
          {label}
        </button>
        <button
          type="button"
          onClick={onRemove}
          aria-label={t('explorer:goOn.remove', { title: item.title })}
          title={t('explorer:goOn.removeShort')}
          className={ROW_ACTION}
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </div>
  );
};
