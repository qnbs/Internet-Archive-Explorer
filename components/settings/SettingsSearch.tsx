import { useAtomValue } from 'jotai';
import type React from 'react';
import { useId, useRef } from 'react';
import { CloseIcon } from '@/components/Icons';
import { Icon } from '@/components/icons/Icon';
import { useLanguage } from '@/hooks/useLanguage';
import { settingsAtom } from '@/store/settings';
import { type FoundSetting, findSettings } from '@/utils/settingsIndex';

interface SettingsSearchFieldProps {
  query: string;
  onChange: (query: string) => void;
}

export const SettingsSearchField: React.FC<SettingsSearchFieldProps> = ({ query, onChange }) => {
  const { t } = useLanguage();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className="flex h-12 items-center gap-3 rounded-md border-2 border-edge bg-field pl-3 focus-within:border-board focus-within:ring-2 focus-within:ring-board">
      <label htmlFor={id} className="sr-only">
        {t('settings:find.label')}
      </label>
      <Icon name="search" className="h-5 w-5 shrink-0 text-soft" />
      <input
        ref={inputRef}
        id={id}
        type="search"
        value={query}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !query) return;
          event.stopPropagation();
          onChange('');
        }}
        placeholder={t('settings:find.label')}
        className="h-full min-w-0 flex-1 bg-transparent text-ink placeholder-soft focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {query && (
        <button
          type="button"
          onClick={() => {
            // The button is about to disappear and would take the focus with it.
            inputRef.current?.focus();
            onChange('');
          }}
          aria-label={t('common:clearSearch')}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-soft hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-board"
        >
          <CloseIcon className="h-4 w-4" aria-hidden />
        </button>
      )}
    </div>
  );
};

interface SettingsResultsProps {
  query: string;
  onPick: (setting: FoundSetting) => void;
}

/** What fits the search, from all sections. */
export const SettingsResults: React.FC<SettingsResultsProps> = ({ query, onPick }) => {
  const { t } = useLanguage();
  const { aiProvider } = useAtomValue(settingsAtom);
  const found = findSettings(query, aiProvider ?? 'gemini', t);
  return (
    <>
      <p role="status" className="pb-2 pt-4 text-soft">
        {found.length > 0
          ? t('settings:find.count', { count: found.length })
          : t('settings:find.nothing')}
      </p>
      <ul className="divide-y divide-line">
        {found.map((setting) => {
          const text = `settings:${setting.section}.${setting.id}`;
          return (
            <li key={setting.id}>
              <button
                type="button"
                onClick={() => onPick(setting)}
                className="group block min-h-11 w-full rounded-md px-3 py-3 text-left hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board"
              >
                <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <span className="font-semibold text-ink group-hover:underline">{t(text)}</span>
                  <span className="text-sm text-soft">
                    {t(`settings:sections.${setting.section}`)}
                  </span>
                </span>
                <span className="mt-0.5 block text-sm text-soft">{t(`${text}Desc`)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
};
