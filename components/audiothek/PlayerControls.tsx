import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { Volume2 } from 'lucide-react';
import type React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { playerTimeAtom, playerVolumeAtom, seekAtom } from '@/store/audioPlayer';
import { formatTime } from '@/utils/audioUtils';

const SLIDER =
  'h-11 min-h-11 w-full min-w-0 cursor-pointer accent-board focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-board';

/** Where the player is in its recording. The same line in the player and in the details of a find. */
export const PlayerTimeline: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { t } = useLanguage();
  const { currentTime, duration } = useAtomValue(playerTimeAtom);
  const seek = useSetAtom(seekAtom);
  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const safeCurrent = safeDuration > 0 ? Math.min(Math.max(currentTime, 0), safeDuration) : 0;
  const currentLabel = formatTime(safeCurrent);
  const totalLabel = formatTime(safeDuration);

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <span className="min-w-11 flex-shrink-0 text-right text-xs tabular-nums text-soft">
        {currentLabel}
      </span>
      <input
        type="range"
        min={0}
        max={safeDuration}
        step={1}
        value={safeCurrent}
        onChange={(event) => seek(Number(event.target.value))}
        aria-label={t('audiothek:player.seek')}
        aria-valuemin={0}
        aria-valuemax={Math.floor(safeDuration)}
        aria-valuenow={Math.floor(safeCurrent)}
        aria-valuetext={t('audiothek:player.seekValue', {
          current: currentLabel,
          total: totalLabel,
        })}
        className={SLIDER}
      />
      <span className="min-w-11 flex-shrink-0 text-xs tabular-nums text-soft">{totalLabel}</span>
    </div>
  );
};

/** For a mouse only: phones and tablets have keys for it, and iPhones ignore what a page sets. */
export const PlayerVolume: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { t } = useLanguage();
  const [volume, setVolume] = useAtom(playerVolumeAtom);
  return (
    <div
      className={`hidden w-28 flex-shrink-0 items-center gap-2 text-soft [@media(pointer:fine)]:flex ${className}`}
    >
      <Volume2 className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={volume}
        onChange={(event) => setVolume(Number(event.target.value))}
        aria-label={t('audiothek:player.volume')}
        aria-valuetext={`${Math.round(volume * 100)} %`}
        className={SLIDER}
      />
    </div>
  );
};
