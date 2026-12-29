import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { CloseIcon } from '@/components/Icons';
import { kindOf } from '@/components/shelf/finds';
import { useLanguage } from '@/hooks/useLanguage';
import { changeFacetsAtom, facetsAtom } from '@/store/search';
import type { Facets } from '@/types';
import { focusMainContent } from '@/utils/focus';
import { nameOfLanguage } from './filterOptions';

interface ActiveFilter {
  id: string;
  label: string;
  without: Partial<Facets>;
}

const yearLabel = ({ yearStart, yearEnd }: Facets, t: (key: string) => string): string => {
  if (yearStart && yearEnd) return `${yearStart}–${yearEnd}`;
  return yearStart
    ? `${t('searchPopover:from')} ${yearStart}`
    : `${t('searchPopover:to')} ${yearEnd}`;
};

const listFilters = (
  facets: Facets,
  t: (key: string) => string,
  language: string,
): ActiveFilter[] => {
  // A link can ask for types that the panel does not offer.
  const kinds = [...facets.mediaType].map((type) => ({
    id: type,
    label:
      type === 'data'
        ? t('searchPopover:data')
        : t(`itemCard:kinds.${kindOf({ mediatype: type })}`),
    without: { mediaType: new Set([...facets.mediaType].filter((other) => other !== type)) },
  }));
  const others: (ActiveFilter | false | undefined | 0 | '')[] = [
    (facets.yearStart || facets.yearEnd) && {
      id: 'years',
      label: yearLabel(facets, t),
      without: { yearStart: undefined, yearEnd: undefined },
    },
    facets.language && {
      id: 'language',
      label: nameOfLanguage(facets.language, language),
      without: { language: undefined },
    },
    facets.availability !== 'all' && {
      id: 'availability',
      label: t(`searchPopover:availabilities.${facets.availability}`),
      without: { availability: 'all' },
    },
    facets.collection && {
      id: 'collection',
      label: facets.collection,
      without: { collection: undefined },
    },
  ];
  return [...kinds, ...others.filter((filter): filter is ActiveFilter => !!filter)];
};

/** Moves the focus to a neighbour before a chip disappears, or to the page after the last one. */
const passFocusOn = (chip: Element | null) => {
  const neighbour = chip?.nextElementSibling ?? chip?.previousElementSibling;
  const next = neighbour?.querySelector('button');
  if (next) next.focus();
  else focusMainContent();
};

/** What narrows the search right now, each with a way to take it away. */
export const ActiveFilters: React.FC = () => {
  const { t, language } = useLanguage();
  const facets = useAtomValue(facetsAtom);
  const change = useSetAtom(changeFacetsAtom);
  const filters = listFilters(facets, t, language);
  if (filters.length === 0) return null;
  return (
    <ul
      aria-label={t('header:filters')}
      className="-m-1.5 flex gap-2 overflow-x-auto p-1.5 [scrollbar-width:none] md:flex-wrap"
    >
      {filters.map(({ id, label, without }) => (
        <li key={id}>
          <button
            type="button"
            onClick={(event) => {
              passFocusOn(event.currentTarget.closest('li'));
              change(without);
            }}
            aria-label={t('searchPopover:remove', { name: label })}
            className="flex min-h-11 items-center gap-2 whitespace-nowrap rounded-md border-2 border-board bg-label px-3 font-semibold text-label-ink hover:brightness-95 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-board"
          >
            {label}
            <CloseIcon className="h-4 w-4" />
          </button>
        </li>
      ))}
    </ul>
  );
};
