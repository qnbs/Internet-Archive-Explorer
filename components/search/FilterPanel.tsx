import { useAtom, useSetAtom } from 'jotai';
import type React from 'react';
import { useId, useRef, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { KIND_ICONS } from '@/components/shelf/KindLabel';
import { FIELD, FIELD_LABEL, PRIMARY_ACTION, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { clearFiltersAtom, facetsAtom, showResultsAtom } from '@/store/search';
import type { Facets, MediaType } from '@/types';
import { CommitField } from './CommitField';
import { AVAILABILITY_OPTIONS, KIND_OPTIONS, languageOptions } from './filterOptions';

const OPTION =
  'flex min-h-11 cursor-pointer items-center gap-2 rounded-md border-2 px-3 text-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-board';
const optionClass = (isChosen: boolean) =>
  `${OPTION} ${isChosen ? 'border-board bg-label font-semibold !text-label-ink' : 'border-edge hover:border-board'}`;

const isYear = (text: string): boolean => /^[1-9]\d{3}$/.test(text);

const toggled = (types: Set<MediaType>, type: MediaType): Set<MediaType> => {
  const next = new Set(types);
  if (!next.delete(type)) next.add(type);
  return next;
};

const AvailabilityFieldset: React.FC<{
  value: Facets['availability'];
  onChange: (availability: Facets['availability']) => void;
}> = ({ value, onChange }) => {
  const { t } = useLanguage();
  const availabilityHintId = useId();
  return (
    <fieldset aria-describedby={availabilityHintId}>
      <legend className={FIELD_LABEL}>{t('searchPopover:availability')}</legend>
      <div className="flex flex-wrap gap-2">
        {AVAILABILITY_OPTIONS.map((availability) => {
          const descId = `${availabilityHintId}-${availability}`;
          return (
            <label key={availability} className={optionClass(value === availability)}>
              <input
                type="radio"
                name="availability"
                className="sr-only"
                checked={value === availability}
                aria-describedby={descId}
                onChange={() => onChange(availability)}
              />
              {t(`searchPopover:availabilities.${availability}`)}
            </label>
          );
        })}
      </div>
      <div className="sr-only">
        {AVAILABILITY_OPTIONS.map((availability) => (
          <span key={availability} id={`${availabilityHintId}-${availability}`}>
            {t(`searchPopover:availabilityTooltips.${availability}`)}
          </span>
        ))}
      </div>
      <p id={availabilityHintId} className="mt-1.5 text-xs text-soft">
        {value === 'free'
          ? t('searchPopover:availabilityTooltips.free')
          : `${t(`searchPopover:availabilityTooltips.${value}`)} ${t('searchPopover:availabilityHint')}`}
      </p>
    </fieldset>
  );
};

/** All search filters. Every change counts at once; the button leads to the finds. */
export const FilterPanel: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t, language } = useLanguage();
  const [facets, setFacets] = useAtom(facetsAtom);
  const clearFilters = useSetAtom(clearFiltersAtom);
  const showResults = useSetAtom(showResultsAtom);
  const languageId = useId();
  const yearHintId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const change = (changes: Partial<Facets>) => setFacets((old) => ({ ...old, ...changes }));

  /** Counts up so that the text fields start anew, also when their text was never passed on. */
  const [resets, setResets] = useState(0);
  const clear = () => {
    clearFilters();
    setResets((count) => count + 1);
  };

  /** An incomplete year would be lost without a word, so it has to be completed first. */
  const showFinds = () => {
    const invalid = panelRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (invalid) {
      invalid.focus();
      return;
    }
    showResults();
    onClose();
  };

  return (
    <div
      ref={panelRef}
      role="group"
      aria-label={t('header:filters')}
      className="absolute right-0 top-full z-30 mt-2 max-h-[min(36rem,calc(100dvh-9rem))] w-[min(26rem,calc(100vw-2rem))] space-y-5 overflow-y-auto rounded-[10px] border-2 border-edge bg-raised p-4 text-ink shadow-dialog"
    >
      <fieldset>
        <legend className={FIELD_LABEL}>{t('searchPopover:mediaType')}</legend>
        <div className="flex flex-wrap gap-2">
          {KIND_OPTIONS.map(({ type, kind }) => (
            <label key={type} className={optionClass(facets.mediaType.has(type))}>
              <input
                type="checkbox"
                className="sr-only"
                checked={facets.mediaType.has(type)}
                onChange={() => change({ mediaType: toggled(facets.mediaType, type) })}
              />
              <Icon name={KIND_ICONS[kind]} className="h-5 w-5" />
              {t(`itemCard:kinds.${kind}`)}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="sr-only">{t('searchPopover:yearRange')}</legend>
        <div className="flex gap-3">
          <CommitField
            key={`from-${resets}`}
            label={t('searchPopover:from')}
            value={facets.yearStart?.toString() ?? ''}
            onCommit={(year) => change({ yearStart: Number(year) || undefined })}
            isComplete={isYear}
            inputMode="numeric"
            hintId={yearHintId}
          />
          <CommitField
            key={`to-${resets}`}
            label={t('searchPopover:to')}
            value={facets.yearEnd?.toString() ?? ''}
            onCommit={(year) => change({ yearEnd: Number(year) || undefined })}
            isComplete={isYear}
            inputMode="numeric"
            hintId={yearHintId}
          />
        </div>
        <p id={yearHintId} className="mt-1.5 text-sm text-soft">
          {t('searchPopover:yearHint')}
        </p>
      </fieldset>

      <div>
        <label htmlFor={languageId} className={FIELD_LABEL}>
          {t('searchPopover:language')}
        </label>
        <select
          id={languageId}
          value={facets.language ?? ''}
          onChange={(event) => change({ language: event.target.value || undefined })}
          className={FIELD}
        >
          <option value="">{t('searchPopover:anyLanguage')}</option>
          {languageOptions(language, facets.language).map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <AvailabilityFieldset
        value={facets.availability}
        onChange={(availability) => change({ availability })}
      />

      <CommitField
        key={`collection-${resets}`}
        label={t('searchPopover:collection')}
        value={facets.collection ?? ''}
        onCommit={(collection) => change({ collection: collection || undefined })}
        placeholder={t('searchPopover:collectionPlaceholder')}
      />

      <div className="flex flex-wrap gap-3">
        <button type="button" className={`flex-1 ${PRIMARY_ACTION}`} onClick={showFinds}>
          {t('searchPopover:showResults')}
        </button>
        <button type="button" className={SECONDARY_ACTION} onClick={clear}>
          {t('searchPopover:clear')}
        </button>
      </div>
    </div>
  );
};
