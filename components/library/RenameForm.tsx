import type React from 'react';
import { useState } from 'react';
import { FIELD, PRIMARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { MAX_NAME_LENGTH } from '@/types';

interface RenameFormProps {
  name: string;
  label: string;
  maxLength?: number;
  onRename: (newName: string) => void;
  onDone: () => void;
}

/** A field in place of a name. Escape leaves everything as it was. */
export const RenameForm: React.FC<RenameFormProps> = ({
  name,
  label,
  maxLength = MAX_NAME_LENGTH,
  onRename,
  onDone,
}) => {
  const { t } = useLanguage();
  const [draft, setDraft] = useState(name);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const newName = draft.trim();
    if (newName && newName !== name) onRename(newName);
    onDone();
  };

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={(event) => event.key === 'Escape' && onDone()}
      className="flex w-full flex-wrap gap-2"
    >
      <input
        autoFocus
        value={draft}
        maxLength={maxLength}
        onChange={(event) => setDraft(event.target.value)}
        aria-label={label}
        className={`${FIELD} min-w-40 flex-1`}
      />
      <button type="submit" className={PRIMARY_ACTION}>
        {t('common:save')}
      </button>
    </form>
  );
};
