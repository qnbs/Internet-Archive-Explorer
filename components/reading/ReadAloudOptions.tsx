import { useAtom } from 'jotai';
import type React from 'react';
import { ChoiceField } from '@/components/ui/ChoiceField';
import { FIELD_LABEL } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { useSleep } from '@/hooks/useSleep';
import { SPEEDS } from '@/store/playerSpeed';
import { readingSpeedAtom } from '@/store/readAloud';
import { SLEEP_MINUTES, sleepAfter } from '@/store/sleepTimer';

const OFF = 'off';
const END_OF_PART = 'endOfPart';

interface VoiceChoiceProps {
  id: string;
  voices: readonly SpeechSynthesisVoice[];
  voice: SpeechSynthesisVoice | undefined;
  onPickVoice: (voiceURI: string) => void;
}

const SleepChoice: React.FC<{ id: string }> = ({ id }) => {
  const { t, language } = useLanguage();
  const [sleep, setSleep] = useSleep();
  // Only the player has parts. A choice made there is shown here, but not offered.
  const isWithPlayer = sleep === END_OF_PART;
  const timer = isWithPlayer ? null : sleep;
  const time =
    timer &&
    new Date(timer.endsAt).toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' });
  return (
    <>
      <div className="min-w-0">
        <span id={`${id}-label`} className={FIELD_LABEL}>
          {t('readAloud:sleep')}
        </span>
        <ChoiceField
          compact
          value={isWithPlayer ? END_OF_PART : String(timer?.minutes ?? OFF)}
          options={[
            { value: OFF, label: t('readAloud:sleepOff') },
            ...SLEEP_MINUTES.map((count) => ({
              value: String(count),
              label: t('readAloud:sleepMinutes', { count }),
            })),
            ...(isWithPlayer
              ? [{ value: END_OF_PART, label: t('readAloud:sleepWithPlayer'), disabled: true }]
              : []),
          ]}
          onPick={(picked) => setSleep(picked === OFF ? null : sleepAfter(Number(picked)))}
          aria-labelledby={`${id}-label`}
          aria-describedby={`${id}-time`}
        />
      </div>
      <p id={`${id}-time`} role="status" className="col-span-full text-soft empty:hidden">
        {time && t('readAloud:sleepAt', { time })}
        {isWithPlayer && t('readAloud:sleepOnlyPlayer')}
      </p>
    </>
  );
};

/** Voice, speed and sleep timer, below the buttons. */
export const ReadAloudOptions: React.FC<VoiceChoiceProps> = ({
  id,
  voices,
  voice,
  onPickVoice,
}) => {
  const { t, language } = useLanguage();
  const [speed, setSpeed] = useAtom(readingSpeedAtom);
  return (
    // The bar can be narrow on a wide screen, so it goes by its own width.
    <div
      id={id}
      data-read-aloud-options
      className="basis-full border-t border-line [container-type:inline-size]"
    >
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 px-3 py-3 [@container(min-width:28rem)]:grid-cols-[minmax(0,1fr)_auto_auto]">
        <div className="col-span-2 min-w-0 [@container(min-width:28rem)]:col-span-1">
          <span id={`${id}-voice`} className={FIELD_LABEL}>
            {t('readAloud:voice')}
          </span>
          <ChoiceField
            compact
            value={voice?.voiceURI ?? ''}
            options={voices.map(({ voiceURI, name, lang }) => ({
              value: voiceURI,
              label: `${name} (${lang.replace('_', '-')})`,
            }))}
            onPick={onPickVoice}
            placeholder={t('readAloud:pickVoice')}
            aria-labelledby={`${id}-voice`}
          />
        </div>
        <div className="min-w-0">
          <span id={`${id}-speed`} className={FIELD_LABEL}>
            {t('readAloud:speed')}
          </span>
          <ChoiceField
            compact
            value={String(speed)}
            options={SPEEDS.map((own) => ({
              value: String(own),
              label: `${own.toLocaleString(language)}×`,
            }))}
            onPick={(picked) => setSpeed(SPEEDS.find((own) => String(own) === picked) ?? 1)}
            aria-labelledby={`${id}-speed`}
          />
        </div>
        <SleepChoice id={`${id}-sleep`} />
      </div>
    </div>
  );
};
