import type React from 'react';
import { useId } from 'react';
import { useSubtitleOptions } from '@/components/detail/subtitleLabel';
import { ChoiceField } from '@/components/ui/ChoiceField';
import { FIELD_LABEL } from '@/components/ui/formStyles';
import { LoadFailed } from '@/components/ui/LoadFailed';
import { useLanguage } from '@/hooks/useLanguage';
import type { useTimedText } from '@/hooks/useTimedText';
import type { Cue } from '@/utils/recordingText';

type LoadedText = ReturnType<typeof useTimedText>;

const Versions: React.FC<{ text: LoadedText }> = ({ text: { texts, chosen, pick } }) => {
  const { t } = useLanguage();
  const id = useId();
  const options = useSubtitleOptions(texts);
  if (texts.length < 2) return null;
  return (
    <div className="px-4 pb-2">
      <label htmlFor={id} className={FIELD_LABEL}>
        {t('recordingText:version')}
      </label>
      <ChoiceField id={id} value={chosen?.name ?? ''} options={options} onPick={pick} />
    </div>
  );
};

const Loading: React.FC<{ takesFocus?: boolean }> = ({ takesFocus }) => {
  const { t } = useLanguage();
  return (
    <div
      role="status"
      aria-busy="true"
      tabIndex={-1}
      data-autofocus={takesFocus || undefined}
      className="space-y-2 rounded-b-xl p-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board"
    >
      <span className="sr-only">{t('recordingText:loading')}</span>
      {['w-full', 'w-4/5', 'w-11/12', 'w-3/5'].map((width) => (
        <div
          key={width}
          className={`h-6 animate-pulse rounded bg-line motion-reduce:animate-none ${width}`}
        />
      ))}
    </div>
  );
};

interface TextWithStatesProps {
  text: LoadedText;
  /** In a dialog of its own. The loading picture has the focus until the lines come. */
  takesFocus?: boolean;
  /** The lines, once they are there. */
  children: (cues: readonly Cue[], isAutomatic: boolean) => React.ReactNode;
}

const Body: React.FC<TextWithStatesProps> = ({ text, takesFocus, children }) => {
  const { t } = useLanguage();
  const { chosen, cues, hasNone, hasFailed, isRetrying, retry } = text;
  if (hasFailed) {
    return (
      <LoadFailed
        isCompact
        headingLevel={3}
        message={t('recordingText:failed')}
        isRetrying={isRetrying}
        onRetry={retry}
      />
    );
  }
  if (hasNone) return <p className="p-4 pt-0">{t('recordingText:none')}</p>;
  if (!cues) return <Loading takesFocus={takesFocus} />;
  return children(cues, chosen?.isAutomatic === true);
};

/** A text with times while it loads, after a failure, and with a choice if there are several. */
export const TextWithStates: React.FC<TextWithStatesProps> = (props) => (
  <>
    <Versions text={props.text} />
    <Body {...props} />
  </>
);
