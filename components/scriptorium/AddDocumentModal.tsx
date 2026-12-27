import { Plus, Search } from 'lucide-react';
import type React from 'react';
import { useId, useState } from 'react';
import { LoadFailed } from '@/components/ui/LoadFailed';
import { useLanguage } from '@/hooks/useLanguage';
import { useScriptoriumTextSearch } from '@/hooks/useScriptoriumTextSearch';
import type { ArchiveItemSummary, Workset } from '@/types';
import { Spinner } from '../Spinner';
import { FIELD, SECONDARY_ACTION } from '../ui/formStyles';
import { Modal } from '../ui/Modal';

interface AddDocumentModalProps {
  workset: Workset;
  onAdd: (item: ArchiveItemSummary) => void;
  onClose: () => void;
}

export const AddDocumentModal: React.FC<AddDocumentModalProps> = ({ workset, onAdd, onClose }) => {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const inputId = useId();
  const { debouncedQuery, results, isLoading, error, refetch } = useScriptoriumTextSearch(query);

  return (
    <Modal
      title={t('scriptorium:addDocumentTo', { worksetName: workset.name })}
      onClose={onClose}
      bodyClassName="px-4 pb-4 sm:px-6"
    >
      <div className="sticky top-0 bg-raised py-3">
        <label htmlFor={inputId} className="sr-only">
          {t('scriptorium:searchPlaceholder')}
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-soft"
            aria-hidden="true"
          />
          <input
            id={inputId}
            type="search"
            data-autofocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('scriptorium:searchPlaceholder')}
            className={`${FIELD} pl-9`}
          />
        </div>
      </div>

      <div className="space-y-2" aria-live="polite" aria-busy={isLoading}>
        {isLoading && (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        )}
        {error && !isLoading && <LoadFailed message={error} onRetry={refetch} />}
        {!isLoading && !error && results.length === 0 && (
          <p className="py-8 text-center text-soft">
            {debouncedQuery ? t('common:noResultsFound') : t('scriptorium:startTyping')}
          </p>
        )}
        {results.map((item) => (
          <div
            key={item.identifier}
            className="flex items-center justify-between gap-3 rounded-md border border-edge bg-page p-3 text-ink"
          >
            <div className="min-w-0">
              <p className="font-semibold [overflow-wrap:anywhere]">{item.title}</p>
              <p className="truncate text-xs text-soft">
                {Array.isArray(item.creator) ? item.creator.join(', ') : item.creator}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onAdd(item);
                onClose();
              }}
              className={`${SECONDARY_ACTION} shrink-0 text-sm`}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{t('common:add')}</span>
            </button>
          </div>
        ))}
      </div>
    </Modal>
  );
};
