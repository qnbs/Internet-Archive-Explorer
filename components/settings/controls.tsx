import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { useId } from 'react';
import { ChoiceField } from '@/components/ui/ChoiceField';
import { defaultSettings, setSettingAtom, settingsAtom } from '@/store/settings';
import type { AppSettings } from '@/types';
import type { SettingId } from '@/utils/settingsIndex';
import { type ControlLabels, SettingRow } from './SettingRow';

/** Reads and stores one setting. Those from before it existed do not have it yet. */
export const useSetting = <K extends keyof AppSettings>(key: K) => {
  const settings = useAtomValue(settingsAtom);
  const store = useSetAtom(setSettingAtom);
  const value = settings[key] ?? defaultSettings[key];
  return [value, (next: AppSettings[K]) => store({ key, value: next })] as const;
};

type KeysWith<Value> = {
  [K in keyof AppSettings]-?: AppSettings[K] extends Value ? K : never;
}[keyof AppSettings];

interface SwitchSettingProps {
  id: SettingId;
  /** Where it is stored, if not under its own name. */
  storedAs?: KeysWith<boolean>;
}

/** On or off. The visible switch is small, the place to tap is not. */
export const SwitchSetting: React.FC<SwitchSettingProps> = ({ id, storedAs }) => {
  const key = storedAs ?? (id as KeysWith<boolean>);
  // One that was never stored counts as off everywhere, so it must not look on here.
  const isOn = useAtomValue(settingsAtom)[key] === true;
  const [, setOn] = useSetting(key);
  return (
    <SettingRow id={id} isInline>
      {(labels) => (
        <label className="-mr-1 flex min-h-11 min-w-14 cursor-pointer items-center justify-center rounded-md has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-board">
          <input
            type="checkbox"
            checked={isOn}
            onChange={(event) => setOn(event.target.checked)}
            className="peer sr-only"
            {...labels}
          />
          <span
            aria-hidden
            className="relative h-7 w-12 rounded-full border-2 border-edge bg-field transition-colors duration-100 after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-edge after:transition-transform after:duration-100 peer-checked:border-board peer-checked:bg-board peer-checked:after:translate-x-5 peer-checked:after:bg-raised motion-reduce:transition-none motion-reduce:after:transition-none"
          />
        </label>
      )}
    </SettingRow>
  );
};

const OPTION =
  'flex min-h-11 cursor-pointer items-center gap-2 rounded-md border-2 px-3 text-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-board';

interface Option<Value extends string> {
  value: Value;
  label: string;
  icon?: React.ReactNode;
}

interface OptionsProps<Value extends string> {
  value: Value;
  options: readonly Option<Value>[];
  onPick: (value: Value) => void;
  labels: ControlLabels;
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

type StoredId = SettingId & keyof AppSettings;

interface PickSettingProps<K extends StoredId> {
  id: K;
  options: readonly Option<AppSettings[K] & string>[];
}

export function OptionsSetting<K extends StoredId>({ id, options }: PickSettingProps<K>) {
  const [value, setValue] = useSetting(id);
  return (
    <SettingRow id={id}>
      {(labels) => (
        <Options
          value={value as AppSettings[K] & string}
          options={options}
          onPick={setValue}
          labels={labels}
        />
      )}
    </SettingRow>
  );
}

/** One of many choices, picked in a dialog. */
export function ChoiceSetting<K extends StoredId>({ id, options }: PickSettingProps<K>) {
  const [value, setValue] = useSetting(id);
  return (
    <SettingRow id={id}>
      {(labels) => (
        <ChoiceField
          compact
          value={String(value)}
          options={options}
          onPick={(next) => setValue(next as AppSettings[K])}
          {...labels}
        />
      )}
    </SettingRow>
  );
}
