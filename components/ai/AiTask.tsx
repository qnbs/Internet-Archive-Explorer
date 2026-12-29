import type React from 'react';
import { useState } from 'react';
import { AILoadingIndicator, type AiWork } from '@/components/AILoadingIndicator';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { formatAiError } from '@/utils/aiErrorMessage';
import { takeLostFocus } from '@/utils/focus';

/** Says that the AI is at work, and lets people stop it. */
export const AiWorking: React.FC<{ work: AiWork; onCancel: () => void }> = ({ work, onCancel }) => {
  const { t } = useLanguage();
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <button type="button" ref={takeLostFocus} onClick={onCancel} className={SECONDARY_ACTION}>
        {t('common:cancel')}
      </button>
      <AILoadingIndicator type={work} />
    </div>
  );
};

export const AiFailure: React.FC<{ failure: unknown }> = ({ failure }) => {
  const { t } = useLanguage();
  return (
    <p role="alert" className="border-l-[6px] border-stripe bg-raised p-3 text-ink">
      {formatAiError(failure, t)}
    </p>
  );
};

interface AiTaskProps {
  work: AiWork;
  /** Before the first answer: what the AI will do. */
  hint?: string;
  startLabel: string;
  /** For a second answer, where one makes sense. */
  againLabel?: string;
  /** There is nothing to ask about. */
  isDisabled?: boolean;
  isPending: boolean;
  failure: unknown;
  onStart: () => void;
  onCancel: () => void;
  /** The answer, as soon as there is one. */
  children?: React.ReactNode;
}

/** One question to the AI: start it, stop it, read the answer or why there is none. */
export const AiTask: React.FC<AiTaskProps> = ({
  work,
  hint,
  startLabel,
  againLabel = startLabel,
  isDisabled,
  isPending,
  failure,
  onStart,
  onCancel,
  children,
}) => {
  const { t } = useLanguage();
  const [isUsed, setIsUsed] = useState(false);
  if (isPending) return <AiWorking work={work} onCancel={onCancel} />;

  const idleLabel = children ? againLabel : startLabel;
  return (
    <div
      ref={isUsed ? takeLostFocus : undefined}
      tabIndex={-1}
      className="space-y-4 focus:outline-none"
    >
      {children}
      {hint && !children && !failure && <p className="max-w-[60ch] text-soft">{hint}</p>}
      {!!failure && <AiFailure failure={failure} />}
      <button
        type="button"
        disabled={isDisabled}
        onClick={() => {
          setIsUsed(true);
          onStart();
        }}
        className={SECONDARY_ACTION}
      >
        {failure ? t('common:retry') : idleLabel}
      </button>
    </div>
  );
};
