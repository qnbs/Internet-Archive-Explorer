import { ArrowLeft, Plus } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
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
    <div className="relative h-full overflow-hidden lg:flex lg:gap-4">
      <div
        className={`h-full min-w-0 flex-col overflow-hidden rounded-[10px] border-2 border-edge bg-raised p-4 lg:flex lg:w-72 lg:shrink-0 ${selectedDocument ? 'hidden' : 'flex'}`}
      >
        <header className="shrink-0 space-y-3 border-b border-line pb-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-11 items-center gap-2 rounded-md px-1 text-sm font-semibold text-link hover:underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('scriptorium:backToHub')}</span>
          </button>
          <div className="flex items-center justify-between gap-2">
            <h1 className="min-w-0 font-display text-xl font-bold text-ink [overflow-wrap:anywhere]">
              {workset.name}
            </h1>
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border-2 border-edge bg-page text-ink hover:border-board focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
              aria-label={t('scriptorium:addDocument')}
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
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
            <p className="p-3 text-center text-sm text-soft">{t('scriptorium:noDocuments')}</p>
          )}
        </div>
      </div>

      <div
        className={`h-full min-w-0 flex-col overflow-hidden rounded-[10px] border-2 border-edge bg-raised lg:flex lg:flex-1 ${selectedDocument ? 'flex' : 'hidden'}`}
      >
        {/* The visible one is hidden on small screens while a document is open. */}
        {selectedDocument && <h1 className="sr-only lg:hidden">{workset.name}</h1>}
        {selectedDocument ? (
          <DocumentReader
            key={JSON.stringify([selectedDocument.worksetId, selectedDocument.identifier])}
            document={selectedDocument}
            onBack={() => onSelectDocument(null)}
          />
        ) : (
          <div className="hidden h-full items-center justify-center p-6 text-center lg:flex">
            <p className="max-w-[44ch] text-soft">{t('scriptorium:selectDocument')}</p>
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
