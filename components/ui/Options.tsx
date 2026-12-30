import type React from 'react';
import { useId } from 'react';

const OPTION =
  'flex min-h-11 cursor-pointer items-center gap-2 rounded-md border-2 px-3 text-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-board';

export interface Option<Value extends string> {
  value: Value;
  label: string;
  icon?: React.ReactNode;
}

interface OptionsProps<Value extends string> {
  value: Value;
  options: readonly Option<Value>[];
  onPick: (value: Value) => void;
  labels: { 'aria-label'?: string; 'aria-labelledby'?: string; 'aria-describedby'?: string };
}

/** A few choices that all fit on the page. */
export function Options<Value extends string>({
  value,
  options,
  onPick,
  labels,
}: OptionsProps<Value>) {
  const name = useId();
  return (
    <div role="radiogroup" className="flex flex-wrap gap-2" {...labels}>
      {options.map((option) => (
        <label
          key={option.value}
          className={`${OPTION} ${
            option.value === value
              ? 'border-board bg-label font-semibold !text-label-ink'
              : 'border-edge hover:border-board'
          }`}
        >
          <input
            type="radio"
            name={name}
            className="sr-only"
            checked={option.value === value}
            onChange={() => onPick(option.value)}
          />
          {option.icon}
          {option.label}
        </label>
      ))}
    </div>
  );
}
