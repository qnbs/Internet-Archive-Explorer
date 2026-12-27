import { RotateCcw, Search } from 'lucide-react';
import type React from 'react';
import { useId, useMemo, useState } from 'react';
import { languageOptions, SORT_OPTIONS } from '@/components/search/filterOptions';
import { FIELD, FIELD_LABEL, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import type { BookDiscoveryFilters, SearchSort } from '@/types';
import { DEFAULT_BOOK_FILTERS, hasActiveBookFilters, parseBookYear } from '@/utils/bookDiscovery';

interface BooksFilterBarProps {
  filters: BookDiscoveryFilters;
  onChange: (next: BookDiscoveryFilters) => void;
}

const isIncompleteYear = (raw: string): boolean => raw.trim().length > 0 && !parseBookYear(raw);

export const BooksFilterBar: React.FC<BooksFilterBarProps> = ({ filters, onChange }) => {
  const { t, language } = useLanguage();
  const searchId = useId();
  const langId = useId();
  const sortId = useId();
  const fromId = useId();
  const toId = useId();
  const yearHintId = useId();

  const [fromDraft, setFromDraft] = useState(filters.yearStart?.toString() ?? '');
  const [toDraft, setToDraft] = useState(filters.yearEnd?.toString() ?? '');

  const languages = useMemo(
    () => languageOptions(language, filters.language),
    [language, filters.language],
  );
  const isFiltered =
    hasActiveBookFilters(filters) || fromDraft.trim() !== '' || toDraft.trim() !== '';

  const update = (patch: Partial<BookDiscoveryFilters>) => onChange({ ...filters, ...patch });

  const handleYearChange = (field: 'yearStart' | 'yearEnd', value: string) => {
    const clean = value.replace(/[^\d]/g, '').slice(0, 4);
    if (field === 'yearStart') {
      setFromDraft(clean);
    } else {
      setToDraft(clean);
    }
    if (clean === '') {
      update({ [field]: undefined });
      return;
    }
    const parsed = parseBookYear(clean);
    if (parsed !== undefined) {
      update({ [field]: parsed });
    }
  };

  const handleReset = () => {
    setFromDraft('');
    setToDraft('');
    onChange(DEFAULT_BOOK_FILTERS);
  };

  return (
    <section
      aria-label={t('books:filters.region')}
      className="rounded-[10px] border-2 border-edge bg-raised p-4 text-ink"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
        <div className="sm:col-span-2 lg:col-span-4">
          <label htmlFor={searchId} className={FIELD_LABEL}>
            {t('books:filters.queryLabel')}
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-soft"
              aria-hidden="true"
            />
            <input
              id={searchId}
              type="search"
              value={filters.query}
              onChange={(event) => update({ query: event.target.value })}
              placeholder={t('books:filters.queryPlaceholder')}
              className={`${FIELD} pl-9`}
            />
          </div>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor={langId} className={FIELD_LABEL}>
            {t('searchPopover:language')}
          </label>
          <select
            id={langId}
            value={filters.language ?? ''}
            onChange={(event) => update({ language: event.target.value || undefined })}
            className={FIELD}
          >
            <option value="">{t('searchPopover:anyLanguage')}</option>
            {languages.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2 lg:col-span-3">
          <div>
            <label htmlFor={fromId} className={FIELD_LABEL}>
              {t('searchPopover:from')}
            </label>
            <input
              id={fromId}
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={fromDraft}
              onChange={(event) => handleYearChange('yearStart', event.target.value)}
              aria-invalid={isIncompleteYear(fromDraft)}
              aria-describedby={yearHintId}
              placeholder="1850"
              className={FIELD}
            />
          </div>
          <div>
            <label htmlFor={toId} className={FIELD_LABEL}>
              {t('searchPopover:to')}
            </label>
            <input
              id={toId}
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={toDraft}
              onChange={(event) => handleYearChange('yearEnd', event.target.value)}
              aria-invalid={isIncompleteYear(toDraft)}
              aria-describedby={yearHintId}
              placeholder="1930"
              className={FIELD}
            />
          </div>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor={sortId} className={FIELD_LABEL}>
            {t('searchPopover:sort')}
          </label>
          <select
            id={sortId}
            value={filters.sort}
            onChange={(event) => update({ sort: event.target.value as SearchSort })}
            className={FIELD}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {t(`searchPopover:sorts.${option}`)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end lg:col-span-1">
          <button
            type="button"
            onClick={handleReset}
            disabled={!isFiltered}
            aria-label={t('books:filters.reset')}
            title={t('books:filters.reset')}
            className={`w-full ${SECONDARY_ACTION} disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span className="lg:sr-only">{t('books:filters.reset')}</span>
          </button>
        </div>
      </div>

      <p id={yearHintId} className="mt-2 text-xs text-soft">
        {t('books:filters.yearHint')}
      </p>
    </section>
  );
};
