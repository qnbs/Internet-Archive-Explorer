import { useAtom } from 'jotai';
import React, { useEffect, useMemo } from 'react';
import { Spinner } from '@/components/Spinner';
import { ScriptoriumHub } from '@/components/scriptorium/ScriptoriumHub';
import { WorkspacePanel } from '@/components/scriptorium/WorkspacePanel';
import { useLanguage } from '@/hooks/useLanguage';
import { useWorksets } from '@/hooks/useWorksets';
import { selectedDocumentIdAtom, selectedWorksetIdAtom } from '@/store/scriptorium';
import type { ConfirmationOptions, Workset } from '@/types';

interface ScriptoriumViewProps {
  showConfirmation: (options: ConfirmationOptions) => void;
}

const hasWorksetDocument = (
  worksets: readonly Workset[],
  worksetId: string | null,
  documentId: string | null,
): boolean => {
  if (!worksetId || !documentId) return true;
  const workset = worksets.find((ws) => ws.id === worksetId);
  return Boolean(workset?.documents.some((d) => d.identifier === documentId));
};

const getWorksetName = (worksets: readonly Workset[], id: string): string =>
  worksets.find((ws) => ws.id === id)?.name ?? '';

const ScriptoriumView: React.FC<ScriptoriumViewProps> = ({ showConfirmation }) => {
  const { t } = useLanguage();
  const { worksets, isLoading, ...worksetsApi } = useWorksets();
  const [selectedWorksetId, setSelectedWorksetId] = useAtom(selectedWorksetIdAtom);
  const [selectedDocumentId, setSelectedDocumentId] = useAtom(selectedDocumentIdAtom);

  const selectedWorkset = useMemo(
    () => worksets.find((ws) => ws.id === selectedWorksetId),
    [worksets, selectedWorksetId],
  );

  const selectedDocument = useMemo(
    () => selectedWorkset?.documents.find((d) => d.identifier === selectedDocumentId) ?? null,
    [selectedWorkset, selectedDocumentId],
  );

  // Deselect document if its workset is no longer selected
  useEffect(() => {
    if (!hasWorksetDocument(worksets, selectedWorksetId, selectedDocumentId)) {
      setSelectedDocumentId(null);
    }
  }, [selectedWorksetId, selectedDocumentId, worksets, setSelectedDocumentId]);

  const handleSelectWorkset = (workset: Workset) => {
    setSelectedWorksetId(workset.id);
  };

  const handleBackToHub = () => {
    setSelectedWorksetId(null);
    setSelectedDocumentId(null);
  };

  const handleDeleteWorkset = (id: string) => {
    showConfirmation({
      title: t('scriptorium:deleteConfirmTitle'),
      message: t('scriptorium:deleteConfirmMessage', { name: getWorksetName(worksets, id) }),
      onConfirm: () => {
        worksetsApi.deleteWorkset(id);
        if (selectedWorksetId === id) handleBackToHub();
      },
    });
  };

  if (isLoading) {
    return (
      <div
        className="flex justify-center items-center h-full"
        role="status"
        aria-live="polite"
        aria-busy="true"
      >
        <Spinner size="lg" />
        <span className="sr-only">{t('common:loading')}</span>
      </div>
    );
  }

  if (selectedWorkset) {
    return (
      <div className="h-[calc(100dvh-13rem)] min-h-80 animate-page-fade-in md:h-[calc(100dvh-6rem)]">
        <WorkspacePanel
          workset={selectedWorkset}
          onBack={handleBackToHub}
          selectedDocument={selectedDocument || null}
          onSelectDocument={(doc) => setSelectedDocumentId(doc?.identifier || null)}
        />
      </div>
    );
  }

  return (
    <div className="animate-page-fade-in">
      <ScriptoriumHub
        worksets={worksets}
        onSelectWorkset={handleSelectWorkset}
        onCreateWorkset={(name) => worksetsApi.createWorkset(name)}
        onDeleteWorkset={handleDeleteWorkset}
        onRenameWorkset={worksetsApi.updateWorksetName}
      />
    </div>
  );
};

export default ScriptoriumView;
