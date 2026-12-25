import { useAtomValue, useSetAtom } from 'jotai';
import { ListPlus, Pause } from 'lucide-react';
import type React from 'react';
import { Icon } from '@/components/icons/Icon';
import { FindCard } from '@/components/shelf/FindCard';
import { useLanguage } from '@/hooks/useLanguage';
import {
  addToQueueAtom,
  currentTrackAtom,
  isPlayingAtom,
  playItemAtom,
  togglePlayPauseAtom,
} from '@/store/audioPlayer';
import type { ArchiveItemSummary } from '@/types';

const BUTTON =
  'inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-md px-2 font-semibold text-link hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-2 focus-visible:outline-board';

/** A recording on a shelf that can be heard right there. */
export const AudioFind: React.FC<{ item: ArchiveItemSummary }> = ({ item }) => {
  const { t } = useLanguage();
  const currentTrack = useAtomValue(currentTrackAtom);
  const isAnyPlaying = useAtomValue(isPlayingAtom);
  const play = useSetAtom(playItemAtom);
  const toggle = useSetAtom(togglePlayPauseAtom);
  const addToQueue = useSetAtom(addToQueueAtom);
  const isCurrent = currentTrack?.identifier === item.identifier;
  const isPlaying = isCurrent && isAnyPlaying;

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1">
        <FindCard item={item} />
      </div>
      <div className="flex justify-between px-1">
        <button
          type="button"
          onClick={() => (isCurrent ? toggle() : void play(item))}
          aria-label={t(isPlaying ? 'audiothek:pauseItem' : 'audiothek:playItem', {
            title: item.title,
          })}
          className={BUTTON}
        >
          {isPlaying ? (
            <Pause className="h-5 w-5" fill="currentColor" aria-hidden />
          ) : (
            <Icon name="play" className="h-5 w-5" />
          )}
          {t(isPlaying ? 'common:pause' : 'audiothek:listen')}
        </button>
        <button
          type="button"
          onClick={() => void addToQueue(item)}
          aria-label={t('audiothek:queueItem', { title: item.title })}
          title={t('audiothek:player.addToQueue')}
          className={BUTTON}
        >
          <ListPlus className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </div>
  );
};
