import { useAtom } from 'jotai';
import type React from 'react';
import { ChoiceField } from '@/components/ui/ChoiceField';
import { FIELD_LABEL } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { sleepAtom } from '@/store/audioPlayer';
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

const SleepChoice: React.FC<{ labelId: string }> = ({ labelId }) => {
  const { t, language } = useLanguage();
  const [sleep, setSleep] = useAtom(sleepAtom);
  // Only the player has parts. A choice made there is shown here, but not offered.
  const isWithPlayer = sleep === END_OF_PART;
  const timer = isWithPlayer ? null : sleep;
  const labelOf = (count: number) => {
    if (timer?.minutes !== count) return t('readAloud:sleepMinutes', { count });
    const at = new Date(timer.endsAt);
    const time = at.toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' });
    return t('readAloud:sleepUntil', { count, time });
  };
  const pick = (picked: string) => {
    if (picked === OFF) setSleep(null);
    else if (picked !== END_OF_PART) setSleep(sleepAfter(Number(picked)));
  };
  return (
    <ChoiceField
      compact
      value={isWithPlayer ? END_OF_PART : String(timer?.minutes ?? OFF)}
      options={[
        { value: OFF, label: t('readAloud:sleepOff') },
        ...SLEEP_MINUTES.map((count) => ({ value: String(count), label: labelOf(count) })),
        ...(isWithPlayer ? [{ value: END_OF_PART, label: t('readAloud:sleepWithPlayer') }] : []),
      ]}
      onPick={pick}
      aria-labelledby={labelId}
    />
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
    <div
      id={id}
      className="grid basis-full grid-cols-[auto_minmax(0,1fr)] gap-3 border-t border-line px-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]"
    >
      <div className="col-span-2 min-w-0 sm:col-span-1">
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
      <div className="min-w-0">
        <span id={`${id}-sleep`} className={FIELD_LABEL}>
          {t('readAloud:sleep')}
        </span>
        <SleepChoice labelId={`${id}-sleep`} />
      </div>
    </div>
  );
};
