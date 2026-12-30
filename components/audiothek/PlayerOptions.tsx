import { useAtom } from 'jotai';
import { X } from 'lucide-react';
import type React from 'react';
import { useId, useRef } from 'react';
import { Options } from '@/components/ui/Options';
import { useLanguage } from '@/hooks/useLanguage';
import { useModalFocusTrap } from '@/hooks/useModalFocusTrap';
import { sleepAtom } from '@/store/audioPlayer';
import { SPEEDS, speedAtom } from '@/store/playerSpeed';

const MINUTES = [15, 30, 45, 60];

const SpeedChoice: React.FC = () => {
  const { t, language } = useLanguage();
  const headingId = useId();
  const [speed, setSpeed] = useAtom(speedAtom);
  return (
    <section>
      <h4 id={headingId} className="mb-2 font-semibold">
        {t('audiothek:player.speed')}
      </h4>
      <Options
        isGrid
        value={String(speed)}
        options={SPEEDS.map((own) => ({
          value: String(own),
          label: `${own.toLocaleString(language)}×`,
        }))}
        onPick={(picked) => setSpeed(SPEEDS.find((own) => String(own) === picked) ?? 1)}
        labels={{ 'aria-labelledby': headingId }}
      />
    </section>
  );
};

const SleepChoice: React.FC = () => {
  const { t, language } = useLanguage();
  const headingId = useId();
  const statusId = useId();
  const [sleep, setSleep] = useAtom(sleepAtom);
  const isTimed = sleep !== null && sleep !== 'endOfPart';
  const pick = (picked: string) => {
    if (picked === 'off') setSleep(null);
    else if (picked === 'endOfPart') setSleep(picked);
    else setSleep({ minutes: Number(picked), endsAt: Date.now() + Number(picked) * 60_000 });
  };
  const time = isTimed
    ? new Date(sleep.endsAt).toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' })
    : '';
  return (
    <section>
      <h4 id={headingId} className="mb-2 font-semibold">
        {t('audiothek:player.sleep')}
      </h4>
      <Options
        isGrid
        value={isTimed ? String(sleep.minutes) : (sleep ?? 'off')}
        options={[
          { value: 'off', label: t('audiothek:player.sleepOff') },
          ...MINUTES.map((count) => ({
            value: String(count),
            label: t('audiothek:player.sleepMinutes', { count }),
          })),
          { value: 'endOfPart', label: t('audiothek:player.sleepEndOfPart') },
        ]}
        onPick={pick}
        labels={{ 'aria-labelledby': headingId, 'aria-describedby': statusId }}
      />
      <p id={statusId} role="status" className="mt-2 text-sm text-soft empty:hidden">
        {isTimed && t('audiothek:player.sleepAt', { time })}
        {sleep === 'endOfPart' && t('audiothek:player.sleepAfterPart')}
      </p>
    </section>
  );
};

/** Speed and sleep timer, above the player. */
export const PlayerOptions: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useLanguage();
  const panelRef = useRef<HTMLDivElement>(null);
  useModalFocusTrap({ modalRef: panelRef, isOpen: true, onClose });
  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label={t('audiothek:player.options')}
      className="absolute bottom-full right-2 mb-2 max-h-[calc(100dvh-12rem)] w-[min(24rem,calc(100vw-1rem))] overflow-y-auto rounded-xl border border-line bg-raised text-ink shadow-dialog animate-fade-in-left motion-reduce:animate-none sm:right-4 md:max-h-[calc(100dvh-8rem)]"
    >
      <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-line bg-raised py-1 pl-4 pr-2">
        <h3 className="font-bold">{t('audiothek:player.options')}</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('audiothek:player.closeOptions')}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-soft hover:bg-page hover:text-ink focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>
      <div className="space-y-4 p-4">
        <SpeedChoice />
        <SleepChoice />
      </div>
    </div>
  );
};
