import type React from 'react';
import { useId, useRef } from 'react';
import { CloseIcon } from '@/components/Icons';
import { Icon } from '@/components/icons/Icon';
import { useLanguage } from '@/hooks/useLanguage';

interface SearchFieldProps {
  label: string;
  query: string;
  onChange: (query: string) => void;
}

/** Searches within one area while you type. Escape empties it. */
export const SearchField: React.FC<SearchFieldProps> = ({ label, query, onChange }) => {
  const { t } = useLanguage();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className="flex h-12 items-center gap-3 rounded-md border-2 border-edge bg-field pl-3 focus-within:border-board focus-within:ring-2 focus-within:ring-board">
      <label htmlFor={id} className="sr-only">
        {label}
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
        placeholder={label}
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
