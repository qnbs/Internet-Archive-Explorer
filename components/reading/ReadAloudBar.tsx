import { useAtom } from 'jotai';
import { Pause, Settings2, SkipBack, SkipForward, Trash2, Volume2, X } from 'lucide-react';
import type React from 'react';
import { useId, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { ChoiceField } from '@/components/ui/ChoiceField';
import { FIELD_LABEL, ROW_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import type { useSpokenText } from '@/hooks/useSpokenText';
import { SPEEDS } from '@/store/playerSpeed';
import { readingSpeedAtom } from '@/store/readAloud';
import { takeLostFocusInPlace } from '@/utils/focus';

const BUTTON =
  'grid h-11 w-11 shrink-0 place-items-center rounded-md text-ink hover:bg-raised aria-expanded:bg-label aria-expanded:text-label-ink disabled:opacity-50 focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-2 focus-visible:outline-board';

interface VoiceChoiceProps {
  id: string;
  voices: readonly SpeechSynthesisVoice[];
  voice: SpeechSynthesisVoice | undefined;
  onPickVoice: (voiceURI: string) => void;
}

const ReadAloudOptions: React.FC<VoiceChoiceProps> = ({ id, voices, voice, onPickVoice }) => {
  const { t, language } = useLanguage();
  const [speed, setSpeed] = useAtom(readingSpeedAtom);
  return (
    <div
      id={id}
      className="grid basis-full grid-cols-[minmax(0,1fr)_auto] gap-3 border-t border-line px-3 py-3"
    >
      <div className="min-w-0">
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
    </div>
  );
};

type Spoken = ReturnType<typeof useSpokenText>;
type Reading = Spoken['reading'];

const PlayButtons: React.FC<{ reading: Reading }> = ({ reading }) => {
  const { t } = useLanguage();
  const { isReading, paragraph, count, play, pause, next, previous } = reading;
  return (
    <>
      <button
        type="button"
        onClick={isReading ? pause : play}
        aria-label={t(isReading ? 'common:pause' : 'readAloud:goOn')}
        className={BUTTON}
      >
        {isReading ? (
          <Pause className="h-5 w-5" fill="currentColor" aria-hidden />
        ) : (
          <Icon name="play" className="h-5 w-5" />
        )}
      </button>
      <button
        type="button"
        onClick={previous}
        disabled={paragraph === 0}
        aria-label={t('readAloud:previous')}
        className={BUTTON}
      >
        <SkipBack className="h-5 w-5" aria-hidden />
      </button>
      <button
        type="button"
        onClick={next}
        disabled={paragraph >= count - 1}
        aria-label={t('readAloud:next')}
        className={BUTTON}
      >
        <SkipForward className="h-5 w-5" aria-hidden />
      </button>
      <span className="min-w-0 flex-1 px-1 tabular-nums text-soft">
        {/* While it reads, the place would be told over the voice. */}
        <span className="sr-only" aria-live={isReading ? 'off' : 'polite'}>
          {t('readAloud:place', { paragraph: paragraph + 1, count })}
        </span>
        <span aria-hidden="true">{`${paragraph + 1}/${count}`}</span>
      </span>
    </>
  );
};

interface SpokenProps {
  spoken: Spoken;
}

/** The button that starts it. It is only there while the bar is not. */
export const ReadAloudButton: React.FC<SpokenProps> = ({ spoken: { reading, start, uses } }) => {
  const { t } = useLanguage();
  if (reading.isOpen) return null;
  return (
    <button
      key={uses}
      ref={uses > 0 ? takeLostFocusInPlace : undefined}
      type="button"
      onClick={start}
      className={ROW_ACTION}
    >
      <Volume2 className="h-5 w-5" aria-hidden="true" />
      {t('readAloud:start')}
    </button>
  );
};

/** Leads back to where the voice was the last time. */
const SavedPlace: React.FC<SpokenProps> = ({ spoken }) => {
  const { t } = useLanguage();
  if (spoken.savedParagraph === undefined) return null;
  return (
    <>
      <button type="button" onClick={spoken.startAtSaved} className={`min-w-0 ${ROW_ACTION}`}>
        <Icon name="play" className="h-5 w-5 shrink-0" />
        {t('readAloud:startAtSaved', { paragraph: spoken.savedParagraph + 1 })}
      </button>
      <button
        type="button"
        onClick={spoken.forgetSaved}
        aria-label={t('readAloud:forgetSaved')}
        title={t('readAloud:forgetSaved')}
        className={`ml-auto ${BUTTON}`}
      >
        <Trash2 className="h-5 w-5" aria-hidden="true" />
      </button>
    </>
  );
};

const Controls: React.FC<SpokenProps> = ({ spoken: { reading, voice, voices, pick } }) => {
  const { t } = useLanguage();
  const [hasOptions, setHasOptions] = useState(false);
  const optionsId = useId();
  // The first choice of a voice leaves them open, or the field would vanish under the finger.
  const pickVoice = (voiceURI: string) => {
    setHasOptions(true);
    pick(voiceURI);
  };
  return (
    <>
      {voice && (
        <>
          <PlayButtons reading={reading} />
          <button
            type="button"
            onClick={() => setHasOptions(!hasOptions)}
            aria-expanded={hasOptions}
            aria-controls={hasOptions ? optionsId : undefined}
            aria-label={t('readAloud:options')}
            className={BUTTON}
          >
            <Settings2 className="h-5 w-5" aria-hidden />
          </button>
        </>
      )}
      <button
        type="button"
        // The button that opened this bar is gone. Here it never starts or stops by accident.
        ref={takeLostFocusInPlace}
        onClick={reading.close}
        aria-label={t('readAloud:stop')}
        className={BUTTON}
      >
        <X className="h-5 w-5" aria-hidden />
      </button>
      {voices.length > 0 && (hasOptions || !voice) && (
        <ReadAloudOptions id={optionsId} voices={voices} voice={voice} onPickVoice={pickVoice} />
      )}
    </>
  );
};

/** Always there: screen readers miss a message that comes together with its place. */
const Message: React.FC<SpokenProps> = ({ spoken: { reading, voice, problem } }) => {
  const { t } = useLanguage();
  const message = problem ?? (reading.hasFailed ? t('readAloud:failed') : null);
  return (
    <p
      role="status"
      className={`px-3 [&:not(:empty)]:py-2 ${reading.isOpen && !voice ? 'min-w-0 flex-1' : 'basis-full'}`}
    >
      {reading.isOpen && message}
    </p>
  );
};

/** The buttons for a text while it is read aloud, or the way back to where that ended. */
export const ReadAloudBar: React.FC<SpokenProps & { className?: string }> = ({
  spoken,
  className = 'border-t border-line bg-page',
}) => {
  const { t } = useLanguage();
  const { isOpen } = spoken.reading;
  const isShown = isOpen || spoken.savedParagraph !== undefined;
  return (
    <section
      aria-label={isShown ? t('readAloud:title') : undefined}
      className={`flex shrink-0 flex-wrap items-center text-sm text-ink ${isShown ? className : ''}`}
    >
      <Message spoken={spoken} />
      {isOpen ? <Controls spoken={spoken} /> : <SavedPlace spoken={spoken} />}
    </section>
  );
};
