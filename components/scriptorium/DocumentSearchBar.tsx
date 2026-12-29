import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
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
        <Search className="h-4 w-4 shrink-0 text-soft" aria-hidden="true" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('scriptorium:reader.searchDocument')}
          aria-label={t('scriptorium:reader.searchDocument')}
          className="min-h-11 w-full min-w-0 rounded-md border border-edge bg-field px-2 text-ink focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
        />
        {query && (
          <button
            type="button"
            onClick={clearSearch}
            aria-label={t('scriptorium:reader.clearSearch')}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-link hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
      {query && (
        <div className="flex shrink-0 items-center gap-2">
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
            className="grid h-11 w-11 place-items-center rounded-md text-ink hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board disabled:opacity-50"
          >
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => goToMatch('next')}
            disabled={matchStarts.length === 0}
            aria-label={t('scriptorium:reader.nextMatch')}
            className="grid h-11 w-11 place-items-center rounded-md text-ink hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board disabled:opacity-50"
          >
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};
