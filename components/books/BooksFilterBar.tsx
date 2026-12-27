import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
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
  filters: BookDiscoveryFilters;
  fromDraft: string;
  toDraft: string;
  isFiltered: boolean;
  onUpdate: (patch: Partial<BookDiscoveryFilters>) => void;
  onYearChange: (field: 'yearStart' | 'yearEnd', value: string) => void;
  onReset: () => void;
}

const BooksSecondaryFilters: React.FC<SecondaryFiltersProps> = ({
  drawerId,
  yearHintId,
  mobileOpen,
  filters,
  fromDraft,
  toDraft,
  isFiltered,
  onUpdate,
  onYearChange,
  onReset,
}) => {
  const { t, language } = useLanguage();
  const langId = useId();
  const sortId = useId();
  const fromId = useId();
  const toId = useId();
  const languages = useMemo(
    () => languageOptions(language, filters.language),
    [language, filters.language],
  );
  const visibility = mobileOpen ? 'grid' : 'hidden lg:grid';

  return (
    <div id={drawerId} className={`${visibility} gap-3 sm:grid-cols-2 lg:contents`}>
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

      <div className="grid grid-cols-2 gap-2 lg:contents">
        <div className="min-w-0">
          <label htmlFor={fromId} className={FIELD_LABEL}>
            {t('searchPopover:from')}
          </label>
          <input
            id={fromId}
            type="text"
            inputMode="numeric"
            maxLength={4}
            value={fromDraft}
            onChange={(event) => onYearChange('yearStart', event.target.value)}
            aria-invalid={isIncompleteYear(fromDraft)}
            aria-describedby={yearHintId}
            placeholder="1850"
            className={FIELD}
          />
        </div>
        <div className="min-w-0">
          <label htmlFor={toId} className={FIELD_LABEL}>
            {t('searchPopover:to')}
          </label>
          <input
            id={toId}
            type="text"
            inputMode="numeric"
            maxLength={4}
            value={toDraft}
            onChange={(event) => onYearChange('yearEnd', event.target.value)}
            aria-invalid={isIncompleteYear(toDraft)}
            aria-describedby={yearHintId}
            placeholder="1930"
            className={FIELD}
          />
        </div>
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
          className={`w-full lg:w-11 lg:px-0 ${SECONDARY_ACTION} disabled:cursor-not-allowed disabled:opacity-50`}
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span className="lg:sr-only">{t('books:filters.reset')}</span>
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
      className={`shrink-0 lg:hidden ${SECONDARY_ACTION}`}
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

const hasAnyDraftYear = (fromDraft: string, toDraft: string): boolean =>
  fromDraft.trim().length > 0 || toDraft.trim().length > 0;

const parseDraftYearUpdate = (
  raw: string,
): { clean: string; shouldApply: boolean; value?: number } => {
  const clean = raw.replace(/[^\d]/g, '').slice(0, 4);
  if (clean === '') return { clean, shouldApply: true, value: undefined };
  const parsed = parseBookYear(clean);
  return { clean, shouldApply: parsed !== undefined, value: parsed };
};

export const BooksFilterBar: React.FC<BooksFilterBarProps> = ({ filters, onChange }) => {
  const { t } = useLanguage();
  const searchId = useId();
  const yearHintId = useId();
  const drawerId = useId();

  const [fromDraft, setFromDraft] = useState(filters.yearStart?.toString() ?? '');
  const [toDraft, setToDraft] = useState(filters.yearEnd?.toString() ?? '');
  const [mobileOpen, setMobileOpen] = useState(false);

  const secondaryCount = countSecondaryFilters(filters);
  const isFiltered = hasActiveBookFilters(filters) || hasAnyDraftYear(fromDraft, toDraft);

  const update = (patch: Partial<BookDiscoveryFilters>) => onChange({ ...filters, ...patch });

  const handleYearChange = (field: 'yearStart' | 'yearEnd', value: string) => {
    const next = parseDraftYearUpdate(value);
    const setDraft = field === 'yearStart' ? setFromDraft : setToDraft;
    setDraft(next.clean);
    if (next.shouldApply) update({ [field]: next.value });
  };

  const handleReset = () => {
    setFromDraft('');
    setToDraft('');
    onChange(DEFAULT_BOOK_FILTERS);
  };

  return (
    <section
      aria-label={t('books:filters.region')}
      className="rounded-[10px] border-2 border-edge bg-raised p-3 text-ink sm:p-4"
    >
      <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[minmax(13rem,1.45fr)_minmax(10.5rem,1fr)_minmax(5rem,0.5fr)_minmax(5rem,0.5fr)_minmax(10.5rem,1fr)_auto] lg:items-end">
        <div className="flex items-end gap-2 lg:block">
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
          filters={filters}
          fromDraft={fromDraft}
          toDraft={toDraft}
          isFiltered={isFiltered}
          onUpdate={update}
          onYearChange={handleYearChange}
          onReset={handleReset}
        />
      </div>

      <p
        id={yearHintId}
        className={`${mobileOpen ? 'block' : 'hidden lg:block'} mt-2 text-xs text-soft`}
      >
        {t('books:filters.yearHint')}
      </p>
    </section>
  );
};
