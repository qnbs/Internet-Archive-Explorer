import type React from 'react';
import { useEffect, useId, useState } from 'react';
import { FIELD, FIELD_LABEL } from '@/components/ui/formStyles';

interface CommitFieldProps {
  label: string;
  value: string;
  onCommit: (value: string) => void;
  /** Decides when a text is complete. An empty field always is. */
  isComplete?: (text: string) => boolean;
  hintId?: string;
  inputMode?: 'numeric' | 'text';
  placeholder?: string;
}

/**
 * Passes a text on when the person is done with it, by leaving the field or with Enter, so that
 * no search starts for half a word. An incomplete text stays and is marked.
 */
export const CommitField: React.FC<CommitFieldProps> = ({
  label,
  value,
  onCommit,
  isComplete = () => true,
  hintId,
  inputMode = 'text',
  placeholder,
}) => {
  const id = useId();
  const [text, setText] = useState(value);
  const [isInvalid, setIsInvalid] = useState(false);
  useEffect(() => {
    setText(value);
    setIsInvalid(false);
  }, [value]);

  const commit = () => {
    const typed = text.trim();
    const isValid = typed === '' || isComplete(typed);
    setIsInvalid(!isValid);
    if (isValid && typed !== value) onCommit(typed);
  };

  return (
    <div className="min-w-0 flex-1">
      <label htmlFor={id} className={FIELD_LABEL}>
        {label}
      </label>
      <input
        id={id}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => event.key === 'Enter' && !event.nativeEvent.isComposing && commit()}
        inputMode={inputMode}
        placeholder={placeholder}
        aria-invalid={isInvalid}
        aria-describedby={hintId}
        className={`${FIELD} aria-[invalid=true]:border-stripe`}
      />
    </div>
  );
};
