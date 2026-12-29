import type React from 'react';
import { useEffect, useId, useState } from 'react';
import { FIELD, FIELD_LABEL, PRIMARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { toWebAddress } from '@/utils/webAddress';

interface AddressFormProps {
  /** The address that is shown at the moment. */
  address: string;
  onSubmit: (address: string) => void;
}

export const AddressForm: React.FC<AddressFormProps> = ({ address, onSubmit }) => {
  const { t } = useLanguage();
  const id = useId();
  const [text, setText] = useState(address);
  const [isWrong, setIsWrong] = useState(false);

  useEffect(() => {
    setText(address);
    setIsWrong(false);
  }, [address]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const page = toWebAddress(text);
    setIsWrong(!page);
    if (page) onSubmit(page);
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor={id} className={FIELD_LABEL}>
        {t('webArchive:address')}
      </label>
      <div className="flex flex-wrap gap-3">
        <input
          id={id}
          name="address"
          type="text"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="example.com"
          aria-invalid={isWrong}
          aria-describedby={isWrong ? `${id}-error` : undefined}
          className={`min-w-0 flex-1 basis-56 ${FIELD}`}
        />
        <button type="submit" className={`shrink-0 ${PRIMARY_ACTION}`}>
          {t('webArchive:lookUp')}
        </button>
      </div>
      {isWrong && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-sm font-semibold text-ink">
          {t('webArchive:invalidAddress')}
        </p>
      )}
    </form>
  );
};
