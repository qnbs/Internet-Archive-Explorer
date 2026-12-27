import { useSetAtom } from 'jotai';
import { Check, ExternalLink, Plus } from 'lucide-react';
import type React from 'react';
import { useEffect, useId, useMemo, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { creditLine } from '@/components/shelf/finds';
import { FIELD, FIELD_LABEL, PRIMARY_ACTION, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { Modal } from '@/components/ui/Modal';
import { useLanguage } from '@/hooks/useLanguage';
import { useWorksets } from '@/hooks/useWorksets';
import { getItemMetadata } from '@/services/archiveService';
import { activeViewAtom } from '@/store/app';
import { selectedDocumentIdAtom, selectedWorksetIdAtom } from '@/store/scriptorium';
import type { ArchiveItemSummary, ArchiveMetadata, BookSourceAssessment, Workset } from '@/types';
import { assessBookSource } from '@/utils/bookAvailability';

interface AddToScriptoriumModalProps {
  item: ArchiveItemSummary;
  initialMetadata?: ArchiveMetadata | null;
  onClose: () => void;
}

interface CompletedState {
  worksetId: string;
  worksetName: string;
}

const CREATE_NEW_VALUE = '__create_new__';

const SourcePreview: React.FC<{
  item: ArchiveItemSummary;
  metadata?: ArchiveMetadata | null;
  assessment: BookSourceAssessment;
  isLoadingMetadata: boolean;
}> = ({ item, metadata, assessment, isLoadingMetadata }) => {
  const { t } = useLanguage();
  const credit = creditLine(item, metadata ?? null);

  return (
    <div className="space-y-2 rounded-md border border-edge bg-page p-3 text-sm">
      <div className="min-w-0">
        <p className="font-semibold text-ink [overflow-wrap:anywhere]">{item.title}</p>
        {credit && <p className="text-soft [overflow-wrap:anywhere]">{credit}</p>}
      </div>
      <p className="text-soft">
        {isLoadingMetadata
          ? t('books:handoff.checkingSource')
          : t(`books:handoff.status.${assessment.status}`, {
              file: assessment.plainTextFile ?? '',
              formats: assessment.ebookFormats.join(', '),
            })}
      </p>
      <a
        href={assessment.detailsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-link underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
      >
        <span>{t('books:handoff.sourceLink')}</span>
        <ExternalLink className="h-4 w-4" aria-hidden="true" />
      </a>
    </div>
  );
};

const HandoffCompleted: React.FC<{
  worksetName: string;
  onStay: () => void;
  onOpenScriptorium: () => void;
}> = ({ worksetName, onStay, onOpenScriptorium }) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-4" role="status">
      <p className="flex items-start gap-2 rounded-md border border-board bg-label p-3 text-sm font-semibold text-label-ink">
        <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{t('books:handoff.added', { workset: worksetName })}</span>
      </p>
      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" onClick={onStay} className={SECONDARY_ACTION}>
          {t('books:handoff.stayInBooks')}
        </button>
        <button type="button" onClick={onOpenScriptorium} className={PRIMARY_ACTION}>
          <Icon name="scriptorium" className="h-5 w-5" />
          {t('books:handoff.openScriptorium')}
        </button>
      </div>
    </div>
  );
};

interface HandoffFormProps {
  worksets: readonly Workset[];
  selectedId: string;
  newWorksetName: string;
  isDuplicate: boolean;
  errorMessage: string | null;
  onSelectWorkset: (id: string) => void;
  onNewNameChange: (value: string) => void;
  onCancel: () => void;
  onSubmit: (event: React.FormEvent) => void;
}

const HandoffForm: React.FC<HandoffFormProps> = ({
  worksets,
  selectedId,
  newWorksetName,
  isDuplicate,
  errorMessage,
  onSelectWorkset,
  onNewNameChange,
  onCancel,
  onSubmit,
}) => {
  const { t } = useLanguage();
  const selectId = useId();
  const newNameId = useId();
  const isCreatingNew = selectedId === CREATE_NEW_VALUE;
  const trimmedNewName = newWorksetName.trim();

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label htmlFor={selectId} className={FIELD_LABEL}>
          {t('books:handoff.chooseWorkset')}
        </label>
        <select
          id={selectId}
          value={selectedId}
          onChange={(event) => onSelectWorkset(event.target.value)}
          className={FIELD}
        >
          {worksets.map((ws) => (
            <option key={ws.id} value={ws.id}>
              {ws.name} ({ws.documents.length})
            </option>
          ))}
          <option value={CREATE_NEW_VALUE}>{t('books:handoff.createNewOption')}</option>
        </select>
      </div>

      {isCreatingNew && (
        <div>
          <label htmlFor={newNameId} className={FIELD_LABEL}>
            {t('books:handoff.newWorksetLabel')}
          </label>
          <input
            id={newNameId}
            type="text"
            value={newWorksetName}
            onChange={(event) => onNewNameChange(event.target.value)}
            placeholder={t('books:handoff.newWorksetPlaceholder')}
            className={FIELD}
          />
        </div>
      )}

      {isDuplicate && (
        <p role="status" className="border-l-4 border-stripe pl-3 text-sm text-ink">
          {t('books:handoff.duplicateNote')}
        </p>
      )}

      {errorMessage && (
        <p role="alert" className="border-l-4 border-stripe pl-3 text-sm text-ink">
          {errorMessage}
        </p>
      )}

      <p className="text-xs text-soft">{t('books:handoff.noAutoAiNote')}</p>

      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" onClick={onCancel} className={SECONDARY_ACTION}>
          {t('common:cancel')}
        </button>
        <button
          type="submit"
          disabled={isDuplicate || (isCreatingNew && !trimmedNewName)}
          className={`${PRIMARY_ACTION} disabled:cursor-not-allowed disabled:opacity-50`}
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          {t('books:handoff.confirm')}
        </button>
      </div>
    </form>
  );
};

const useBookMetadata = (identifier: string, initialMetadata?: ArchiveMetadata | null) => {
  const [metadata, setMetadata] = useState<ArchiveMetadata | null>(initialMetadata ?? null);
  const [isLoading, setIsLoading] = useState(!initialMetadata);

  useEffect(() => {
    if (initialMetadata) {
      setMetadata(initialMetadata);
      setIsLoading(false);
      return;
    }
    const controller = new AbortController();
    setIsLoading(true);
    getItemMetadata(identifier, { signal: controller.signal })
      .then((fetched) => setMetadata(fetched))
      .catch(() => {
        if (!controller.signal.aborted) setMetadata(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [identifier, initialMetadata]);

  return { metadata, isLoading };
};

const rollbackCreatedWorkset = (id: string | null, deleteWorkset: (id: string) => void): void => {
  if (!id) return;
  try {
    deleteWorkset(id);
  } catch {
    // Best-effort rollback if storage itself threw
  }
};

export const AddToScriptoriumModal: React.FC<AddToScriptoriumModalProps> = ({
  item,
  initialMetadata,
  onClose,
}) => {
  const { t } = useLanguage();
  const { worksets, createWorkset, deleteWorkset, addDocumentToWorkset } = useWorksets();
  const setActiveView = useSetAtom(activeViewAtom);
  const setSelectedWorksetId = useSetAtom(selectedWorksetIdAtom);
  const setSelectedDocumentId = useSetAtom(selectedDocumentIdAtom);

  const { metadata, isLoading } = useBookMetadata(item.identifier, initialMetadata);
  const [selectedId, setSelectedId] = useState<string>(() =>
    worksets.length > 0 ? worksets[0].id : CREATE_NEW_VALUE,
  );
  const [newWorksetName, setNewWorksetName] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [completed, setCompleted] = useState<CompletedState | null>(null);

  useEffect(() => {
    if (selectedId !== CREATE_NEW_VALUE && !worksets.some((ws) => ws.id === selectedId)) {
      setSelectedId(worksets.length > 0 ? worksets[0].id : CREATE_NEW_VALUE);
    }
  }, [selectedId, worksets]);

  const assessment = useMemo(
    () => assessBookSource(item.identifier, metadata),
    [item.identifier, metadata],
  );
  const chosenWorkset = useMemo(
    () => worksets.find((ws) => ws.id === selectedId),
    [worksets, selectedId],
  );
  const isDuplicate = Boolean(
    chosenWorkset?.documents.some((doc) => doc.identifier === item.identifier),
  );

  const resolveTargetWorkset = (): { target: Workset; createdId: string | null } | null => {
    if (selectedId === CREATE_NEW_VALUE) {
      const trimmedName = newWorksetName.trim();
      if (!trimmedName) {
        setErrorMessage(t('books:handoff.nameRequired'));
        return null;
      }
      const created = createWorkset(trimmedName);
      return { target: created, createdId: created.id };
    }
    if (!chosenWorkset || isDuplicate) return null;
    return { target: chosenWorkset, createdId: null };
  };

  const handleConfirm = (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    let createdWorksetId: string | null = null;
    try {
      const resolved = resolveTargetWorkset();
      if (!resolved) return;
      createdWorksetId = resolved.createdId;
      addDocumentToWorkset({ worksetId: resolved.target.id, item });
      setCompleted({ worksetId: resolved.target.id, worksetName: resolved.target.name });
    } catch {
      rollbackCreatedWorkset(createdWorksetId, deleteWorkset);
      setErrorMessage(t('books:handoff.storageFailed'));
    }
  };

  const handleOpenInScriptorium = () => {
    if (!completed) return;
    setSelectedWorksetId(completed.worksetId);
    setSelectedDocumentId(item.identifier);
    setActiveView('scriptorium');
    onClose();
  };

  return (
    <Modal
      title={t('books:handoff.title')}
      subtitle={t('books:handoff.subtitle')}
      onClose={onClose}
      size="md"
    >
      <div className="space-y-4">
        <SourcePreview
          item={item}
          metadata={metadata}
          assessment={assessment}
          isLoadingMetadata={isLoading}
        />
        {completed ? (
          <HandoffCompleted
            worksetName={completed.worksetName}
            onStay={onClose}
            onOpenScriptorium={handleOpenInScriptorium}
          />
        ) : (
          <HandoffForm
            worksets={worksets}
            selectedId={selectedId}
            newWorksetName={newWorksetName}
            isDuplicate={isDuplicate}
            errorMessage={errorMessage}
            onSelectWorkset={(id) => {
              setSelectedId(id);
              setErrorMessage(null);
            }}
            onNewNameChange={(value) => {
              setNewWorksetName(value);
              setErrorMessage(null);
            }}
            onCancel={onClose}
            onSubmit={handleConfirm}
          />
        )}
      </div>
    </Modal>
  );
};
