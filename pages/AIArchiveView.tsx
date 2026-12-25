import { useAtom, useAtomValue } from 'jotai';
import React, { useEffect, useMemo, useState } from 'react';
import {
  AIArchiveDetailContent,
  AIArchiveDetailPane,
} from '@/components/ai-archive/AIArchiveDetailPane';
import { AIArchiveList } from '@/components/ai-archive/AIArchiveList';
import { AIArchiveSidebar } from '@/components/ai-archive/AIArchiveSidebar';
import { BrainIcon } from '@/components/Icons';
import { Modal } from '@/components/ui/Modal';
import { useLanguage } from '@/hooks/useLanguage';
import { useMediaQuery, WIDE_LAYOUT } from '@/hooks/useMediaQuery';
import {
  aiArchiveAtom,
  aiArchiveSearchQueryAtom,
  filteredAndSortedEntriesAtom,
  selectedAIEntryIdAtom,
} from '@/store/aiArchive';
import type { AIArchiveFilter, AIArchiveSortOption } from '@/types';

const AIArchiveEmptyState: React.FC = () => {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-8 col-span-full">
      <BrainIcon className="w-16 h-16 text-gray-600 dark:text-gray-400 mb-4" />
      <h2 className="text-xl font-bold text-gray-900 dark:text-white">
        {t('aiArchive:empty.title')}
      </h2>
      <p className="mt-2 max-w-sm text-gray-800 dark:text-gray-300">
        {t('aiArchive:empty.description')}
      </p>
    </div>
  );
};

const AIArchiveView: React.FC = () => {
  const { t } = useLanguage();
  const isWide = useMediaQuery(WIDE_LAYOUT);
  const allEntries = useAtomValue(aiArchiveAtom);
  const [searchQuery, setSearchQuery] = useAtom(aiArchiveSearchQueryAtom);
  const [selectedEntryId, setSelectedEntryId] = useAtom(selectedAIEntryIdAtom);
  const filteredAndSortedEntries = useAtomValue(filteredAndSortedEntriesAtom);

  // UI state for filter/sort is kept local to the view
  const [filter, setFilter] = useState<AIArchiveFilter>({ type: 'all' });
  const [sort, setSort] = useState<AIArchiveSortOption>('timestamp_desc');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const selectedEntry = useMemo(() => {
    return allEntries.find((e) => e.id === selectedEntryId) || null;
  }, [allEntries, selectedEntryId]);

  // When filter changes, deselect entry if it's not in the new filtered list
  useEffect(() => {
    if (selectedEntryId && !filteredAndSortedEntries.some((e) => e.id === selectedEntryId)) {
      setSelectedEntryId(null);
    }
  }, [filteredAndSortedEntries, selectedEntryId, setSelectedEntryId]);

  if (allEntries.length === 0) {
    return (
      <div className="animate-page-fade-in flex items-center justify-center min-h-[60vh]">
        <AIArchiveEmptyState />
      </div>
    );
  }

  const sidebarProps = { filter, setFilter, searchQuery, setSearchQuery, sort, setSort };

  return (
    <div className="flex flex-col md:flex-row gap-6 h-full min-h-[calc(100vh-10rem)] animate-page-fade-in">
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-30 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        >
          <div className="bg-gray-900 w-72 h-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <AIArchiveSidebar {...sidebarProps} onClose={() => setIsSidebarOpen(false)} />
          </div>
        </div>
      )}
      <div className="hidden md:block">
        <AIArchiveSidebar {...sidebarProps} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
          <div className="lg:col-span-1">
            <AIArchiveList
              entries={filteredAndSortedEntries}
              selectedEntryId={selectedEntryId}
              onSelectEntry={setSelectedEntryId}
              onOpenFilters={() => setIsSidebarOpen(true)}
            />
          </div>
          {isWide ? (
            <div className="lg:col-span-1">
              <AIArchiveDetailPane selectedEntry={selectedEntry} />
            </div>
          ) : (
            selectedEntry && (
              <Modal
                title={t(`aiArchive:types.${selectedEntry.type}`)}
                onClose={() => setSelectedEntryId(null)}
                size="full"
              >
                <AIArchiveDetailContent selectedEntry={selectedEntry} />
              </Modal>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default AIArchiveView;
