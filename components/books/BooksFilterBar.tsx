import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import type React from 'react';
import { useId, useMemo, useState } from 'react';
import { BooksLendingLinks } from '@/components/books/BookLending';
import { CommitField } from '@/components/search/CommitField';
import { languageOptions, SORT_OPTIONS } from '@/components/search/filterOptions';
import { FIELD, FIELD_LABEL, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import type { BookDiscoveryFilters, SearchSort } from '@/types';
import { DEFAULT_BOOK_FILTERS, hasActiveBookFilters, parseBookYear } from '@/utils/bookDiscovery';

interface BooksFilterBarProps {
  filters: BookDiscoveryFilters;
  resetVersion: number;
  onChange: (next: BookDiscoveryFilters) => void;
  onReset: () => void;
}

const isValidBookYear = (raw: string): boolean => parseBookYear(raw) !== undefined;

const countSecondaryFilters = (filters: BookDiscoveryFilters): number =>
  [
    Boolean(filters.language),
    filters.yearStart !== undefined || filters.yearEnd !== undefined,
    filters.sort !== DEFAULT_BOOK_FILTERS.sort,
  ].filter(Boolean).length;

interface SecondaryFiltersProps {
  drawerId: string;
  yearHintId: string;
  mobileOpen: boolean;
  resetVersion: number;
  filters: BookDiscoveryFilters;
  isFiltered: boolean;
  onUpdate: (patch: Partial<BookDiscoveryFilters>) => void;
  onReset: () => void;
}

const BooksSecondaryFilters: React.FC<SecondaryFiltersProps> = ({
  drawerId,
  yearHintId,
  mobileOpen,
  resetVersion,
  filters,
  isFiltered,
  onUpdate,
  onReset,
}) => {
  const { t, language } = useLanguage();
  const langId = useId();
  const sortId = useId();
  const languages = useMemo(
    () => languageOptions(language, filters.language),
    [language, filters.language],
  );
  const visibility = mobileOpen ? 'grid' : 'hidden xl:grid';

  return (
    <div id={drawerId} className={`${visibility} gap-3 sm:grid-cols-2 xl:contents`}>
      <div className="min-w-0">
        <label htmlFor={langId} className={FIELD_LABEL}>
          {t('searchPopover:language')}
        </label>
        <select
          id={langId}
          value={filters.language ?? ''}
          onChange={(event) => onUpdate({ language: event.target.value || undefined })}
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

      <div className="grid grid-cols-2 gap-2 xl:contents">
        <CommitField
          key={`from-${resetVersion}`}
          label={t('searchPopover:from')}
          value={filters.yearStart?.toString() ?? ''}
          onCommit={(year) => onUpdate({ yearStart: parseBookYear(year) })}
          isComplete={isValidBookYear}
          inputMode="numeric"
          placeholder="1850"
          hintId={yearHintId}
        />
        <CommitField
          key={`to-${resetVersion}`}
          label={t('searchPopover:to')}
          value={filters.yearEnd?.toString() ?? ''}
          onCommit={(year) => onUpdate({ yearEnd: parseBookYear(year) })}
          isComplete={isValidBookYear}
          inputMode="numeric"
          placeholder="1930"
          hintId={yearHintId}
        />
      </div>

      <div className="min-w-0">
        <label htmlFor={sortId} className={FIELD_LABEL}>
          {t('searchPopover:sort')}
        </label>
        <select
          id={sortId}
          value={filters.sort}
          onChange={(event) => onUpdate({ sort: event.target.value as SearchSort })}
          className={FIELD}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {t(`searchPopover:sorts.${option}`)}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-end">
        <button
          type="button"
          onClick={onReset}
          disabled={!isFiltered}
          aria-label={t('books:filters.reset')}
          title={t('books:filters.reset')}
          className={`w-full xl:w-11 xl:px-0 ${SECONDARY_ACTION} disabled:cursor-not-allowed disabled:opacity-50`}
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span className="xl:sr-only">{t('books:filters.reset')}</span>
        </button>
      </div>
    </div>
  );
};

const MobileFilterToggle: React.FC<{
  mobileOpen: boolean;
  drawerId: string;
  secondaryCount: number;
  onToggle: () => void;
}> = ({ mobileOpen, drawerId, secondaryCount, onToggle }) => {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={mobileOpen}
      aria-controls={drawerId}
      className={`shrink-0 xl:hidden ${SECONDARY_ACTION}`}
    >
      <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
      <span>{t('books:filters.moreFilters')}</span>
      {secondaryCount > 0 && (
        <span className="rounded bg-label px-1.5 text-xs font-bold text-label-ink">
          {secondaryCount}
        </span>
      )}
    </button>
  );
};

const LendingCatalogToggle: React.FC<{
  checked: boolean;
  onToggle: (checked: boolean) => void;
}> = ({ checked, onToggle }) => {
  const { t } = useLanguage();
  const checkboxId = useId();
  const hintId = useId();

  return (
    <div className="mt-3 flex flex-col gap-1 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <label
        htmlFor={checkboxId}
        className={`inline-flex min-h-11 cursor-pointer items-center gap-2.5 self-start rounded-md border-2 px-3 py-2 text-sm font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-board ${
          checked
            ? 'border-board bg-label text-label-ink'
            : 'border-edge bg-page text-ink hover:border-board'
        }`}
      >
        <input
          id={checkboxId}
          type="checkbox"
          checked={checked}
          aria-describedby={hintId}
          onChange={(event) => onToggle(event.target.checked)}
          className="h-4 w-4 shrink-0 accent-board"
        />
        <span>{t('books:lending.filterOnly')}</span>
      </label>
      <p id={hintId} className="text-xs text-soft">
        {t('books:lending.filterNote')}
      </p>
    </div>
  );
};

export const BooksFilterBar: React.FC<BooksFilterBarProps> = ({
  filters,
  resetVersion,
  onChange,
  onReset,
}) => {
  const { t } = useLanguage();
  const searchId = useId();
  const yearHintId = useId();
  const drawerId = useId();
  const [mobileOpen, setMobileOpen] = useState(false);

  const secondaryCount = countSecondaryFilters(filters);
  const isFiltered = hasActiveBookFilters(filters);
  const update = (patch: Partial<BookDiscoveryFilters>) => onChange({ ...filters, ...patch });

  return (
    <section
      aria-label={t('books:filters.region')}
      className="rounded-[10px] border-2 border-edge bg-raised p-3 text-ink sm:p-4"
    >
      <div className="flex flex-col gap-3 xl:grid xl:grid-cols-[minmax(13rem,1.45fr)_minmax(10.5rem,1fr)_minmax(5rem,0.5fr)_minmax(5rem,0.5fr)_minmax(10.5rem,1fr)_auto] xl:items-end">
        <div className="flex items-end gap-2 xl:block">
          <div className="min-w-0 flex-1">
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

          <MobileFilterToggle
            mobileOpen={mobileOpen}
            drawerId={drawerId}
            secondaryCount={secondaryCount}
            onToggle={() => setMobileOpen((open) => !open)}
          />
        </div>

        <BooksSecondaryFilters
          drawerId={drawerId}
          yearHintId={yearHintId}
          mobileOpen={mobileOpen}
          resetVersion={resetVersion}
          filters={filters}
          isFiltered={isFiltered}
          onUpdate={update}
          onReset={onReset}
        />
      </div>

      <p
        id={yearHintId}
        className={`${mobileOpen ? 'block' : 'hidden xl:block'} mt-2 text-xs text-soft`}
      >
        {t('books:filters.yearHint')}
      </p>

      <LendingCatalogToggle
        checked={Boolean(filters.lendingOnly)}
        onToggle={(lendingOnly) => update({ lendingOnly })}
      />

      <div className="mt-3">
        <BooksLendingLinks />
      </div>
    </section>
  );
};
