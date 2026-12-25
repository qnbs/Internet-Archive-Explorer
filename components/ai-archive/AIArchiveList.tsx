import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { Icon } from '@/components/icons/Icon';
import { EmptyState } from '@/components/ui/EmptyState';
import { FIELD, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import {
  aiArchiveFilterAtom,
  aiArchiveSearchQueryAtom,
  aiArchiveSortAtom,
  filteredAndSortedEntriesAtom,
  selectedAIEntryIdAtom,
} from '@/store/aiArchive';
import type { AIArchiveSortOption } from '@/types';
import { AIArchiveItemCard } from './AIArchiveItemCard';

const SORTS: readonly [AIArchiveSortOption, string][] = [
  ['timestamp_desc', 'aiArchive:sort.newest'],
  ['timestamp_asc', 'aiArchive:sort.oldest'],
  ['type_asc', 'aiArchive:sort.type'],
];

const SEARCH_ID = 'ai-archive-search';

const NothingFound: React.FC = () => {
  const { t } = useLanguage();
  const setText = useSetAtom(aiArchiveSearchQueryAtom);
  const setFilter = useSetAtom(aiArchiveFilterAtom);
  const showAll = () => {
    setText('');
    setFilter({ type: 'all' });
    // This button is about to disappear.
    document.getElementById(SEARCH_ID)?.focus();
  };
  return (
    <EmptyState title={t('common:noResultsFound')}>
      <button type="button" onClick={showAll} className={SECONDARY_ACTION}>
        {t('aiArchive:showAll')}
      </button>
    </EmptyState>
  );
};

/** The texts of a shelf, with search and order. */
export const AIArchiveList: React.FC = () => {
  const { t } = useLanguage();
  const entries = useAtomValue(filteredAndSortedEntriesAtom);
  const [text, setText] = useAtom(aiArchiveSearchQueryAtom);
  const [sort, setSort] = useAtom(aiArchiveSortAtom);
  const [selectedId, setSelectedId] = useAtom(selectedAIEntryIdAtom);
  return (
    <div className="space-y-3">
      <div className="relative">
        <Icon
          name="search"
          className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-soft"
        />
        <input
          id={SEARCH_ID}
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t('aiArchive:searchPlaceholder')}
          aria-label={t('aiArchive:searchPlaceholder')}
          className={`${FIELD} pl-10`}
        />
      </div>
      <select
        value={sort}
        onChange={(event) => setSort(event.target.value as AIArchiveSortOption)}
        aria-label={t('aiArchive:filters.sort')}
        className={FIELD}
      >
        {SORTS.map(([value, name]) => (
          <option key={value} value={value}>
            {t(name)}
          </option>
        ))}
      </select>
      <ul className="space-y-1">
        {entries.map((entry) => (
          <li key={entry.id}>
            <AIArchiveItemCard
              entry={entry}
              isOpen={entry.id === selectedId}
              onOpen={setSelectedId}
            />
          </li>
        ))}
      </ul>
      {entries.length === 0 && <NothingFound />}
    </div>
  );
};
