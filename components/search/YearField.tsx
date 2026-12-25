import type React from 'react';
import { useEffect, useId, useState } from 'react';
import { FIELD, FIELD_LABEL } from '@/components/ui/formStyles';

interface YearFieldProps {
  label: string;
  year: number | undefined;
  onChange: (year: number | undefined) => void;
}

/** Takes over a year only when all four digits are there, so half a year starts no search. */
export const YearField: React.FC<YearFieldProps> = ({ label, year, onChange }) => {
  const id = useId();
  const [text, setText] = useState('');
  useEffect(() => setText(year === undefined ? '' : String(year)), [year]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const digits = event.target.value.replace(/\D/g, '').slice(0, 4);
    setText(digits);
    if (digits === '') onChange(undefined);
    if (digits.length === 4) onChange(Number(digits));
  };

  return (
    <div className="min-w-0 flex-1">
      <label htmlFor={id} className={FIELD_LABEL}>
        {label}
      </label>
      <input
        id={id}
        value={text}
        onChange={handleChange}
        onBlur={() => setText(year === undefined ? '' : String(year))}
        inputMode="numeric"
        placeholder={label}
        className={FIELD}
      />
    </div>
  );
};
