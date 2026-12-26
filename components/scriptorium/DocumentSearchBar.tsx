import React, { useEffect, useState } from 'react';
import { ChevronDownIcon, ChevronUpIcon, CloseIcon, SearchIcon } from '@/components/Icons';
import { useLanguage } from '@/hooks/useLanguage';
import { findLiteralMatchStarts } from '@/utils/literalTextSearch';

interface DocumentSearchBarProps {
  text: string;
  onSearch: (query: string) => void;
}

export const DocumentSearchBar: React.FC<DocumentSearchBarProps> = ({ text, onSearch }) => {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [matchStarts, setMatchStarts] = useState<number[]>([]);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);

  useEffect(() => {
    onSearch(query);
    const starts = findLiteralMatchStarts(text, query);
    setMatchStarts(starts);
    setCurrentMatchIndex(0);
  }, [query, text, onSearch]);

  const goToMatch = (direction: 'next' | 'prev') => {
    if (matchStarts.length === 0) return;

    const newIndex =
      direction === 'next'
        ? (currentMatchIndex + 1) % matchStarts.length
        : (currentMatchIndex - 1 + matchStarts.length) % matchStarts.length;

    setCurrentMatchIndex(newIndex);

    const offset = matchStarts[newIndex];
    const element = document.querySelector(`mark[data-match-index="${offset}"]`);
    element?.scrollIntoView({ behavior: 'instant', block: 'center' });
  };

  const clearSearch = () => {
    setQuery('');
  };

  return (
    <div className="flex-shrink-0 px-2 border-t border-line bg-page flex flex-wrap items-center justify-between text-sm gap-x-2">
      <div className="flex items-center gap-2 flex-grow min-w-0 basis-36">
        <SearchIcon className="w-4 h-4 text-soft flex-shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('scriptorium:reader.searchDocument')}
          aria-label={t('scriptorium:reader.searchDocument')}
          className="bg-field min-h-11 min-w-0 px-2 focus-visible:outline-board w-full"
        />
        {query && (
          <button
            type="button"
            onClick={clearSearch}
            aria-label={t('scriptorium:reader.clearSearch')}
            className="h-11 w-11 shrink-0 grid place-items-center text-link hover:bg-raised"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        )}
      </div>
      {query && (
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-soft">
            {matchStarts.length > 0
              ? t('scriptorium:reader.matchCount', {
                  current: currentMatchIndex + 1,
                  total: matchStarts.length,
                  count: matchStarts.length,
                })
              : t('scriptorium:reader.noMatches')}
          </span>
          <button
            type="button"
            onClick={() => goToMatch('prev')}
            disabled={matchStarts.length === 0}
            aria-label={t('scriptorium:reader.previousMatch')}
            className="h-11 w-11 rounded grid place-items-center hover:bg-raised disabled:opacity-50"
          >
            <ChevronUpIcon />
          </button>
          <button
            type="button"
            onClick={() => goToMatch('next')}
            disabled={matchStarts.length === 0}
            aria-label={t('scriptorium:reader.nextMatch')}
            className="h-11 w-11 rounded grid place-items-center hover:bg-raised disabled:opacity-50"
          >
            <ChevronDownIcon />
          </button>
        </div>
      )}
    </div>
  );
};
