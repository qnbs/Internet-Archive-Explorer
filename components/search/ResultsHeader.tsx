import { useAtom, useAtomValue } from 'jotai';
import type React from 'react';
import { useId } from 'react';
import { LabelHeading } from '@/components/shelf/LabelHeading';
import { CacheAgeIndicator } from '@/components/ui/CacheAgeIndicator';
import { FIELD } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { lastCacheAgeAtom } from '@/store/cacheAge';
import { facetsAtom, searchQueryAtom } from '@/store/search';
import type { SearchSort } from '@/types';
import { ActiveFilters } from './ActiveFilters';
import { SORT_OPTIONS } from './filterOptions';

/** Finds younger than this need no note about their age. */
const FRESH_FOR_MS = 10 * 60 * 1000;

/** What was searched for, in which order the finds stand, and which filters are on. */
export const ResultsHeader: React.FC = () => {
  const { t } = useLanguage();
  const query = useAtomValue(searchQueryAtom).trim();
  const [facets, setFacets] = useAtom(facetsAtom);
  const loadedAt = useAtomValue(lastCacheAgeAtom);
  const isStale = loadedAt !== null && Date.now() - loadedAt > FRESH_FOR_MS;
  const sortId = useId();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2 border-b-[3px] border-board">
        <LabelHeading>
          <span className="line-clamp-2 break-words">{query || t('common:allFinds')}</span>
        </LabelHeading>
        <div className="flex items-center gap-2 pb-2">
          {isStale && <CacheAgeIndicator />}
          <label htmlFor={sortId} className="sr-only">
            {t('searchPopover:sort')}
          </label>
          <select
            id={sortId}
            value={facets.sort ?? 'relevance'}
            onChange={(event) =>
              setFacets((old) => ({ ...old, sort: event.target.value as SearchSort }))
            }
            className={`!w-auto !px-2 ${FIELD}`}
          >
            {SORT_OPTIONS.map((sort) => (
              <option key={sort} value={sort}>
                {t(`searchPopover:sorts.${sort}`)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <ActiveFilters />
    </div>
  );
};
