import { Check, ChevronDown, Globe2, Search, X } from 'lucide-react';
import type React from 'react';
import { useId, useMemo, useRef, useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { type Choice, matchChoices } from '@/utils/choiceOptions';
import { languageOptions } from '@/utils/itemLanguages';
import { Modal } from './Modal';

interface Props {
  id?: string;
  value: string;
  options: readonly Choice[];
  onPick: (next: string) => void;
  disabled?: boolean;
  /** On the button while nothing is chosen. */
  placeholder?: string;
  compact?: boolean;
  languages?: boolean;
  triggerRef?: React.Ref<HTMLButtonElement>;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'data-autofocus'?: boolean;
}

interface OptionsProps extends Props {
  title: string;
  dismiss: () => void;
}

function isIgnoredKeyEvent(event: React.KeyboardEvent): boolean {
  if (event.nativeEvent.isComposing) return true;
  return event.altKey || event.ctrlKey || event.metaKey;
}

function resolveNextOptionIndex(
  key: string,
  index: number,
  length: number,
  fromInput: boolean,
): number | null {
  const map: Record<string, number> = {
    ArrowDown: (index + 1) % length,
    ArrowUp: index <= 0 ? length - 1 : index - 1,
    ...(fromInput ? {} : { Home: 0, End: length - 1 }),
  };
  return key in map ? map[key] : null;
}

function handleChoiceKeyDown(
  event: React.KeyboardEvent,
  input: HTMLInputElement | null,
  list: HTMLDivElement | null,
) {
  if (isIgnoredKeyEvent(event)) return;
  const buttons = Array.from(list?.querySelectorAll<HTMLButtonElement>('button:enabled') ?? []);
  if (!buttons.length) return;
  const fromInput = event.target === input;
  if (fromInput && event.key === 'Enter') {
    event.preventDefault();
    buttons[0].click();
    return;
  }
  const next = resolveNextOptionIndex(
    event.key,
    buttons.indexOf(event.target as HTMLButtonElement),
    buttons.length,
    fromInput,
  );
  if (next === null) return;
  event.preventDefault();
  buttons[next].focus();
}

function findEnabledChoice(results: readonly Choice[], targetValue?: string): Choice | undefined {
  return results.find((row) => row.value === targetValue && !row.disabled);
}

function resolveLabelledByText(labelledBy?: string): string {
  if (!labelledBy) return '';
  return labelledBy
    .trim()
    .split(/\s+/)
    .map((id) => document.getElementById(id)?.textContent?.trim() ?? '')
    .filter(Boolean)
    .join(' ');
}

function resolveChoiceHeading(
  props: Props,
  button: HTMLButtonElement,
  fallbackTitle: string,
): string {
  const linked = resolveLabelledByText(props['aria-labelledby']);
  const heading = props['aria-label'] || linked || button.labels?.[0]?.textContent;
  return heading?.trim() || fallbackTitle;
}

function ClearSearchButton({ onClick }: { onClick: () => void }) {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      aria-label={t('searchPopover:picker.clear')}
      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md focus-visible:outline focus-visible:outline-board"
      onClick={onClick}
    >
      <X size={18} aria-hidden />
    </button>
  );
}

function ChoiceSearchBar({
  inputRef,
  query,
  languages,
  count,
  onQueryChange,
  onClear,
  onKeyDown,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>;
  query: string;
  languages?: boolean;
  count: number;
  onQueryChange: (next: string) => void;
  onClear: () => void;
  onKeyDown: (event: React.KeyboardEvent) => void;
}) {
  const { t } = useLanguage();
  const searchLabel = t(
    languages ? 'searchPopover:picker.languageSearch' : 'searchPopover:picker.search',
  );
  const statusText = count
    ? t('searchPopover:picker.count', { count })
    : t('searchPopover:picker.empty');
  return (
    <div className="px-3 pt-3 pb-2">
      <div className="flex items-center gap-2 rounded-lg border border-edge bg-field px-3 text-soft focus-within:ring-2 focus-within:ring-board">
        <Search size={18} aria-hidden />
        <input
          ref={inputRef}
          type="search"
          autoComplete="off"
          spellCheck={false}
          dir="auto"
          aria-label={searchLabel}
          placeholder={searchLabel}
          className="min-h-11 w-full min-w-0 bg-transparent text-base text-ink outline-none placeholder-soft [&::-webkit-search-cancel-button]:appearance-none"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={onKeyDown}
          maxLength={languages ? 96 : 240}
        />
        {query && <ClearSearchButton onClick={onClear} />}
      </div>
      <p role="status" className="mt-1 px-1 text-sm text-soft">
        {statusText}
      </p>
    </div>
  );
}

function ChoiceOptionLeading({ row, languages }: { row: Choice; languages?: boolean }) {
  if (row.code) {
    return (
      <span
        aria-hidden
        className="min-w-10 rounded-md border border-current px-1 py-1 text-center text-xs font-bold uppercase"
      >
        {row.code}
      </span>
    );
  }
  if (languages && row.value === '') {
    return <Globe2 size={22} className="mx-2 shrink-0" aria-hidden />;
  }
  return null;
}

function ChoiceOptionText({ row }: { row: Choice }) {
  const { t } = useLanguage();
  const showNative = Boolean(row.native && row.native !== row.label);
  return (
    <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
      {row.custom && <span className="block text-sm">{t('searchPopover:picker.raw')}</span>}
      <bdi dir="auto" className="block font-semibold">
        {row.label}
      </bdi>
      {showNative && (
        <bdi dir="auto" className="block text-sm" lang={row.code || undefined}>
          {row.native}
        </bdi>
      )}
    </span>
  );
}

function ChoiceOptionRow({
  row,
  isSelected,
  isTabStop,
  isFirst,
  languages,
  onKeyDown,
  onFocus,
  onSelect,
}: {
  row: Choice;
  isSelected: boolean;
  isTabStop: boolean;
  isFirst: boolean;
  languages?: boolean;
  onKeyDown: (event: React.KeyboardEvent) => void;
  onFocus: () => void;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      disabled={row.disabled}
      onKeyDown={onKeyDown}
      tabIndex={isTabStop ? 0 : -1}
      onFocus={onFocus}
      data-autofocus={isFirst ? true : undefined}
      aria-pressed={isSelected}
      className="flex min-h-12 w-full items-center gap-3 rounded-lg border-l-4 border-transparent px-3 py-2 text-left text-ink hover:bg-raised focus-visible:outline focus-visible:-outline-offset-2 focus-visible:outline-board disabled:opacity-50 aria-pressed:border-stripe aria-pressed:bg-label aria-pressed:text-label-ink"
      onClick={onSelect}
    >
      <ChoiceOptionLeading row={row} languages={languages} />
      <ChoiceOptionText row={row} />
      {isSelected && <Check className="shrink-0" size={20} aria-hidden />}
    </button>
  );
}

function ChoiceDialog({ title, options, value, languages, onPick, dismiss }: OptionsProps) {
  const [query, setQuery] = useState('');
  const [roving, setRoving] = useState<string>();
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const results = useMemo(
    () => matchChoices(options, query, Boolean(languages)),
    [options, query, languages],
  );
  const searchable = Boolean(languages) || options.length > 7;
  const first = findEnabledChoice(results, value) ?? results.find((row) => !row.disabled);
  const tabStop = findEnabledChoice(results, roving) ?? first;
  const move = (event: React.KeyboardEvent) =>
    handleChoiceKeyDown(event, input.current, list.current);
  const resetQuery = () => {
    setRoving(undefined);
    setQuery('');
    input.current?.focus();
  };

  return (
    <Modal
      title={title}
      size="sm"
      isChoice
      leading={languages ? <Globe2 size={21} aria-hidden /> : undefined}
      bodyClassName="!overflow-hidden flex min-h-0 flex-col"
      onClose={dismiss}
    >
      {searchable && (
        <ChoiceSearchBar
          inputRef={input}
          query={query}
          languages={languages}
          count={results.length}
          onQueryChange={(next) => {
            setRoving(undefined);
            setQuery(next);
          }}
          onClear={resetQuery}
          onKeyDown={move}
        />
      )}
      <div
        ref={list}
        role="group"
        aria-label={title}
        className="min-h-0 space-y-1 overflow-y-auto overscroll-contain px-2 py-2"
      >
        {results.map((row) => (
          <ChoiceOptionRow
            key={row.value}
            row={row}
            isSelected={row.value === value}
            isTabStop={row === tabStop}
            isFirst={row === first}
            languages={languages}
            onKeyDown={move}
            onFocus={() => setRoving(row.value)}
            onSelect={() => {
              dismiss();
              onPick(row.value);
            }}
          />
        ))}
      </div>
    </Modal>
  );
}

function ChoiceTriggerLabel({ id, label }: { id: string; label: string }) {
  return (
    <>
      <bdi id={id} dir="auto" className="block min-w-0 truncate">
        {label}
      </bdi>
      <ChevronDown size={18} aria-hidden className="shrink-0 text-link" />
    </>
  );
}

export function ChoiceField(props: Props) {
  const { t } = useLanguage();
  const [title, setTitle] = useState('');
  const description = useId();
  const current = props.options.find((item) => item.value === props.value);
  const label = current?.label ?? (props.value || props.placeholder || '');
  const describedBy = [props['aria-describedby'], description].filter(Boolean).join(' ');
  const isDisabled = Boolean(props.disabled) || !props.options.length;
  const widthClass = props.compact ? 'w-auto' : 'w-full';
  return (
    <>
      <button
        ref={props.triggerRef}
        id={props.id}
        type="button"
        value={props.value}
        data-autofocus={props['data-autofocus'] || undefined}
        disabled={isDisabled}
        aria-label={props['aria-label']}
        aria-labelledby={props['aria-labelledby']}
        aria-describedby={describedBy}
        aria-haspopup="dialog"
        aria-expanded={Boolean(title)}
        className={`inline-flex min-h-11 min-w-0 max-w-full items-center justify-between gap-2 rounded-lg border-2 border-edge bg-field px-3 py-2 text-left text-ink hover:border-board focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-board disabled:opacity-50 ${widthClass}`}
        onClick={(event) => {
          const button = event.currentTarget;
          button.focus({ preventScroll: true });
          setTitle(resolveChoiceHeading(props, button, t('searchPopover:picker.title')));
        }}
      >
        <ChoiceTriggerLabel id={description} label={label} />
      </button>
      {title && !props.disabled && (
        <ChoiceDialog {...props} title={title} dismiss={() => setTitle('')} />
      )}
    </>
  );
}

export function LanguageField({
  value,
  id,
  onPick,
}: {
  value?: string;
  id: string;
  onPick: (language?: string) => void;
}) {
  const { t, language } = useLanguage();
  const options = useMemo(
    () => [
      { value: '', label: t('searchPopover:anyLanguage') },
      ...languageOptions(language, value),
    ],
    [language, t, value],
  );
  return (
    <ChoiceField
      id={id}
      value={value ?? ''}
      languages
      options={options}
      onPick={(next) => onPick(next || undefined)}
    />
  );
}
