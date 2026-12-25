import type React from 'react';
import { useEffect, useState } from 'react';
import { PlusIcon, SearchIcon } from '@/components/Icons';
import { useDebounce } from '@/hooks/useDebounce';
import { useLanguage } from '@/hooks/useLanguage';
import { searchArchive } from '@/services/archiveService';
import type { ArchiveItemSummary, Workset } from '@/types';
import { Spinner } from '../Spinner';
import { FIELD, PRIMARY_ACTION } from '../ui/formStyles';
import { Modal } from '../ui/Modal';

interface AddDocumentModalProps {
  workset: Workset;
  onAdd: (item: ArchiveItemSummary) => void;
  onClose: () => void;
}

export const AddDocumentModal: React.FC<AddDocumentModalProps> = ({ workset, onAdd, onClose }) => {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ArchiveItemSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const debouncedQuery = useDebounce(query, 500);

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults([]);
      return;
    }
    setIsLoading(true);
    searchArchive(`(${debouncedQuery}) AND mediatype:(texts)`, 1, [], undefined, 10)
      .then((data) => {
        setResults(data.response?.docs || []);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [debouncedQuery]);

  return (
    <Modal
      title={t('scriptorium.addDocumentTo', { worksetName: workset.name })}
      onClose={onClose}
      bodyClassName="px-4 pb-4 sm:px-6"
    >
      <div className="sticky top-0 bg-white py-4 dark:bg-gray-800">
        <label htmlFor="doc-search-input" className="sr-only">
          {t('scriptorium.searchPlaceholder')}
        </label>
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />
        <input
          id="doc-search-input"
          data-autofocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('scriptorium.searchPlaceholder')}
          className={`${FIELD} pl-10`}
        />
      </div>
      <div className="space-y-2" aria-live="polite" aria-busy={isLoading}>
        {isLoading && (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        )}
        {!isLoading && results.length === 0 && (
          <p className="py-8 text-center text-gray-600 dark:text-gray-400">
            {debouncedQuery ? t('common:noResultsFound') : t('scriptorium.startTyping')}
          </p>
        )}
        {results.map((item) => (
          <div
            key={item.identifier}
            className="flex items-center justify-between gap-3 rounded-md bg-gray-100 p-3 dark:bg-gray-700/50"
          >
            <div className="min-w-0">
              <p className="break-words font-semibold">{item.title}</p>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                {Array.isArray(item.creator) ? item.creator.join(', ') : item.creator}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onAdd(item);
                onClose();
              }}
              className={`${PRIMARY_ACTION} shrink-0 text-sm`}
            >
              <PlusIcon className="h-4 w-4" />
              <span>{t('common:add')}</span>
            </button>
          </div>
        ))}
      </div>
    </Modal>
  );
};
