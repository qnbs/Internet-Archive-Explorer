import type React from 'react';
import { useId } from 'react';
import { AILoadingIndicator } from '@/components/AILoadingIndicator';
import { GeminiKeyPrompt } from '@/components/GeminiKeyPrompt';
import { FIELD, FIELD_LABEL, PRIMARY_ACTION, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { StoryFinds } from './StoryFinds';

const SUGGESTIONS = ['lighthouse', 'tape', 'museum', 'arcade'] as const;
/** Enough for a page of notes, without surprising costs. */
const MAX_LENGTH = 4000;

interface StoryFormProps {
  draft: string;
  isReady: boolean;
  isWriting: boolean;
  onChange: (draft: string) => void;
  onWrite: () => void;
  onCancel: () => void;
}

export const StoryForm: React.FC<StoryFormProps> = ({
  draft,
  isReady,
  isWriting,
  onChange,
  onWrite,
  onCancel,
}) => {
  const { t } = useLanguage();
  const id = useId();
  const suggestions = SUGGESTIONS.map((name) => t(`storyteller:suggestions.${name}`));

  // Own words stay. Only a suggestion that nobody touched makes room for the next.
  const isOwn = draft.trim() !== '' && !suggestions.includes(draft);
  const withIdea = (suggestion: string) =>
    isOwn ? `${draft.trimEnd()}\n${suggestion}` : suggestion;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onWrite();
      }}
      className="space-y-4"
    >
      <div>
        <label htmlFor={id} className={FIELD_LABEL}>
          {t('storyteller:draft')}
        </label>
        <textarea
          id={id}
          name="draft"
          rows={4}
          maxLength={MAX_LENGTH}
          value={draft}
          onChange={(event) => onChange(event.target.value)}
          aria-describedby={`${id}-hint`}
          className={`resize-y leading-relaxed ${FIELD}`}
        />
        <p id={`${id}-hint`} className="mt-1 text-sm text-soft">
          {t('storyteller:draftHint')}
        </p>
      </div>
      <StoryFinds hintId={`${id}-finds`} />
      {!isReady && <GeminiKeyPrompt />}
      {isReady && !isWriting && (
        <button type="submit" disabled={!draft.trim()} className={PRIMARY_ACTION}>
          {t('storyteller:write')}
        </button>
      )}
      {isWriting && (
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" onClick={onCancel} className={SECONDARY_ACTION}>
            {t('common:cancel')}
          </button>
          <AILoadingIndicator type="story" />
        </div>
      )}
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-ink">
          {t('storyteller:suggestionsTitle')}
        </legend>
        <ul className="grid gap-2 sm:grid-cols-2">
          {suggestions.map((suggestion) => (
            <li key={suggestion}>
              <button
                type="button"
                disabled={withIdea(suggestion).length > MAX_LENGTH}
                onClick={() => onChange(withIdea(suggestion))}
                className="h-full min-h-11 w-full rounded-md border-2 border-edge px-3 py-2 text-left text-ink enabled:hover:border-board enabled:hover:bg-raised disabled:opacity-50 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-board"
              >
                {suggestion}
              </button>
            </li>
          ))}
        </ul>
      </fieldset>
    </form>
  );
};
