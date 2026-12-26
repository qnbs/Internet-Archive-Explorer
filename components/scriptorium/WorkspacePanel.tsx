import React, { useState } from 'react';
import { ArrowLeftIcon, PlusIcon } from '@/components/Icons';
import { useLanguage } from '@/hooks/useLanguage';
import { useWorksets } from '@/hooks/useWorksets';
import type { Workset, WorksetDocument } from '@/types';
import { AddDocumentModal } from './AddDocumentModal';
import { DocumentListItem } from './DocumentListItem';
import { DocumentReader } from './DocumentReader';

interface WorkspacePanelProps {
  workset: Workset;
  onBack: () => void;
  selectedDocument: WorksetDocument | null;
  onSelectDocument: (doc: WorksetDocument | null) => void;
}

export const WorkspacePanel: React.FC<WorkspacePanelProps> = ({
  workset,
  onBack,
  selectedDocument,
  onSelectDocument,
}) => {
  const { t } = useLanguage();
  const worksetsApi = useWorksets();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  return (
    <div className="relative h-full overflow-hidden md:flex md:gap-6">
      {/* Document List Panel */}
      <div
        className={`absolute inset-0 transition-transform motion-reduce:transition-none duration-200 ease-in-out md:relative md:w-1/3 lg:w-1/4 flex flex-col bg-raised rounded-lg p-4 overflow-hidden ${selectedDocument ? '-translate-x-full md:translate-x-0' : 'translate-x-0'}`}
      >
        <header className="flex-shrink-0">
          <button
            onClick={onBack}
            className="flex items-center space-x-2 min-h-11 text-sm text-link hover:underline mb-4"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            <span>{t('scriptorium:backToHub')}</span>
          </button>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-ink truncate pr-2">{workset.name}</h2>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex h-11 w-11 items-center justify-center bg-page hover:bg-raised rounded-md text-link flex-shrink-0"
              aria-label={t('scriptorium:addDocument')}
            >
              <PlusIcon className="w-5 h-5" />
            </button>
          </div>
        </header>
        <div className="flex-grow overflow-y-auto space-y-2 pr-1">
          {workset.documents.length > 0 ? (
            workset.documents.map((doc) => (
              <DocumentListItem
                key={doc.identifier}
                document={doc}
                isSelected={selectedDocument?.identifier === doc.identifier}
                onSelect={() => onSelectDocument(doc)}
                onRemove={() =>
                  worksetsApi.removeDocumentFromWorkset({
                    worksetId: workset.id,
                    documentId: doc.identifier,
                  })
                }
              />
            ))
          ) : (
            <p className="text-center text-soft text-sm p-4">{t('scriptorium:noDocuments')}</p>
          )}
        </div>
      </div>
      {/* Document Reader Panel */}
      <div
        className={`absolute inset-0 transition-transform motion-reduce:transition-none duration-200 ease-in-out md:relative md:w-2/3 lg:w-3/4 flex flex-col bg-raised rounded-lg overflow-hidden ${selectedDocument ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}`}
      >
        {selectedDocument ? (
          <DocumentReader document={selectedDocument} onBack={() => onSelectDocument(null)} />
        ) : (
          <div className="hidden md:flex items-center justify-center h-full">
            <p className="text-soft">{t('scriptorium:selectDocument')}</p>
          </div>
        )}
      </div>
      {isAddModalOpen && (
        <AddDocumentModal
          workset={workset}
          onAdd={(item) => worksetsApi.addDocumentToWorkset({ worksetId: workset.id, item })}
          onClose={() => setIsAddModalOpen(false)}
        />
      )}
    </div>
  );
};
