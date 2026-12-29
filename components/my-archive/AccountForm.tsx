import type React from 'react';
import { useState } from 'react';
import { FIELD, FIELD_LABEL, PRIMARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { isEmail, readName } from '@/utils/profileUtils';

interface AccountFormProps {
  initialName: string;
  isSearching: boolean;
  onSearch: (name: string) => void;
}

/** Asks for the public name. An email address is never sent anywhere. */
export const AccountForm: React.FC<AccountFormProps> = ({ initialName, isSearching, onSearch }) => {
  const { t } = useLanguage();
  const [name, setName] = useState(initialName);
  const [hasEmail, setHasEmail] = useState(false);

  const search = (event: React.FormEvent) => {
    event.preventDefault();
    if (isSearching) return;
    setHasEmail(isEmail(name));
    if (readName(name) && !isEmail(name)) onSearch(name);
  };

  return (
    <form onSubmit={search} noValidate>
      <label htmlFor="my-archive-name" className={FIELD_LABEL}>
        {t('myArchive:connect.name')}
      </label>
      <p id="my-archive-hint" className="mb-2 text-soft">
        {t('myArchive:connect.nameHint')}
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id="my-archive-name"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setHasEmail(false);
          }}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={`${hasEmail ? 'my-archive-email ' : ''}my-archive-hint my-archive-privacy`}
          aria-invalid={hasEmail || undefined}
          className={FIELD}
        />
        <button
          type="submit"
          disabled={!readName(name)}
          aria-disabled={isSearching}
          className={`${PRIMARY_ACTION} shrink-0 aria-disabled:opacity-50`}
        >
          {t(isSearching ? 'myArchive:connect.searching' : 'myArchive:connect.button')}
        </button>
      </div>
      <p id="my-archive-email" role="alert" className="mt-2 font-semibold empty:mt-0">
        {hasEmail && t('myArchive:connect.noEmail')}
      </p>
    </form>
  );
};
