import type React from 'react';
import { useId } from 'react';

const OPTION =
  'flex min-h-11 cursor-pointer items-center gap-2 rounded-md border-2 text-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-board';

export interface Option<Value extends string> {
  value: Value;
  label: string;
  icon?: React.ReactNode;
}

interface OptionsProps<Value extends string> {
  value: Value;
  options: readonly Option<Value>[];
  onPick: (value: Value) => void;
  /** In even columns instead of one after the other. */
  isGrid?: boolean;
  labels: { 'aria-label'?: string; 'aria-labelledby'?: string; 'aria-describedby'?: string };
}

/** A few choices that all fit on the page. */
export function Options<Value extends string>({
  value,
  options,
  onPick,
  isGrid = false,
  labels,
}: OptionsProps<Value>) {
  const name = useId();
  return (
    <div
      role="radiogroup"
      className={isGrid ? 'grid grid-cols-3 gap-2 text-center' : 'flex flex-wrap gap-2'}
      {...labels}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className={`${OPTION} ${isGrid ? 'justify-center px-1' : 'px-3'} ${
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
