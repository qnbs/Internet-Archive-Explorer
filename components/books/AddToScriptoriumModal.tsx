import { useAtom, useSetAtom, useStore } from 'jotai';
import { Check, ExternalLink, Plus } from 'lucide-react';
import type React from 'react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Icon } from '@/components/icons/Icon';
import { creditLine } from '@/components/shelf/finds';
import { ChoiceField } from '@/components/ui/ChoiceField';
import { FIELD, FIELD_LABEL, PRIMARY_ACTION, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { Modal } from '@/components/ui/Modal';
import { useItemMetadata } from '@/hooks/useItemMetadata';
import { useLanguage } from '@/hooks/useLanguage';
import { activeViewAtom } from '@/store/app';
import { commitIndexedDbPersistKey } from '@/store/persistStorage';
import {
  STORAGE_KEY as SCRIPTORIUM_STORAGE_KEY,
  selectedDocumentIdAtom,
  selectedWorksetIdAtom,
  worksetsAtom,
} from '@/store/scriptorium';
import { toastAtom } from '@/store/toast';
import type {
  ArchiveItemSummary,
  ArchiveMetadata,
  BookSourceAssessment,
  Workset,
  WorksetDocument,
} from '@/types';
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
  isSaving: boolean;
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
  isSaving,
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
        <ChoiceField
          id={selectId}
          value={selectedId}
          disabled={isSaving}
          options={[
            ...worksets.map(({ id, name, documents }) => ({
              value: id,
              label: `${name} (${documents.length})`,
            })),
            { value: CREATE_NEW_VALUE, label: t('books:handoff.createNewOption') },
          ]}
          onPick={onSelectWorkset}
        />
      </div>

      {isCreatingNew && (
        <div>
          <label htmlFor={newNameId} className={FIELD_LABEL}>
            {t('books:handoff.newWorksetLabel')}
          </label>
          <input
            id={newNameId}
            type="text"
            disabled={isSaving}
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
        <button type="button" onClick={onCancel} disabled={isSaving} className={SECONDARY_ACTION}>
          {t('common:cancel')}
        </button>
        <button
          type="submit"
          disabled={isSaving || isDuplicate || (isCreatingNew && !trimmedNewName)}
          className={`${PRIMARY_ACTION} disabled:cursor-not-allowed disabled:opacity-50`}
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          {t('books:handoff.confirm')}
        </button>
      </div>
    </form>
  );
};

interface PlannedHandoff {
  nextWorksets: Workset[];
  worksetId: string;
  worksetName: string;
}

interface HandoffTarget {
  selectedId: string;
  newName: string;
  newWorksetId: string;
  item: ArchiveItemSummary;
}

const buildNextWorksets = (
  worksets: readonly Workset[],
  target: HandoffTarget,
): PlannedHandoff | null => {
  if (target.selectedId === CREATE_NEW_VALUE) {
    const id = target.newWorksetId;
    const doc: WorksetDocument = { ...target.item, notes: '', worksetId: id };
    const created: Workset = { id, name: target.newName, documents: [doc] };
    return { nextWorksets: [...worksets, created], worksetId: id, worksetName: target.newName };
  }
  const existing = worksets.find((ws) => ws.id === target.selectedId);
  if (!existing || existing.documents.some((doc) => doc.identifier === target.item.identifier)) {
    return null;
  }
  const doc: WorksetDocument = { ...target.item, notes: '', worksetId: existing.id };
  const nextWorksets = worksets.map((ws) =>
    ws.id === existing.id ? { ...ws, documents: [...ws.documents, doc] } : ws,
  );
  return { nextWorksets, worksetId: existing.id, worksetName: existing.name };
};

const reconcileItemRestriction = (
  item: ArchiveItemSummary,
  metadata?: ArchiveMetadata | null,
): ArchiveItemSummary => {
  const flag =
    metadata?.metadata.identifier === item.identifier
      ? metadata.metadata['access-restricted-item']
      : undefined;
  return flag !== undefined ? { ...item, 'access-restricted-item': flag } : item;
};

const commitHandoffReconciled = async (
  store: ReturnType<typeof useStore>,
  target: HandoffTarget,
): Promise<PlannedHandoff | null> => {
  for (let attempt = 0; attempt < 3; attempt++) {
    const base = store.get(worksetsAtom);
    const plan = buildNextWorksets(base, target);
    if (!plan) return null;
    const committed = await commitIndexedDbPersistKey(SCRIPTORIUM_STORAGE_KEY, plan.nextWorksets);
    if (committed && store.get(worksetsAtom) === base) {
      store.set(worksetsAtom, plan.nextWorksets);
      return plan;
    }
  }
  throw new Error('Workset state changed concurrently during save');
};

export const AddToScriptoriumModal: React.FC<AddToScriptoriumModalProps> = ({
  item,
  initialMetadata,
  onClose,
}) => {
  const { t } = useLanguage();
  const store = useStore();
  const [worksets] = useAtom(worksetsAtom);
  const setToast = useSetAtom(toastAtom);
  const setActiveView = useSetAtom(activeViewAtom);
  const setSelectedWorksetId = useSetAtom(selectedWorksetIdAtom);
  const setSelectedDocumentId = useSetAtom(selectedDocumentIdAtom);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const { data: metadata = null, isLoading } = useItemMetadata(item.identifier, initialMetadata);
  const [selectedId, setSelectedId] = useState<string>(() =>
    worksets.length > 0 ? worksets[0].id : CREATE_NEW_VALUE,
  );
  const [newWorksetName, setNewWorksetName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [completed, setCompleted] = useState<CompletedState | null>(null);

  useEffect(() => {
    if (selectedId !== CREATE_NEW_VALUE && !worksets.some((ws) => ws.id === selectedId)) {
      setSelectedId(worksets.length > 0 ? worksets[0].id : CREATE_NEW_VALUE);
    }
  }, [selectedId, worksets]);

  const assessment = useMemo(
    () => assessBookSource(item.identifier, metadata, item),
    [item, metadata],
  );
  const chosenWorkset = useMemo(
    () => worksets.find((ws) => ws.id === selectedId),
    [worksets, selectedId],
  );
  const isDuplicate = Boolean(
    chosenWorkset?.documents.some((doc) => doc.identifier === item.identifier),
  );

  const handleConfirm = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    const trimmedName = newWorksetName.trim();
    if (selectedId === CREATE_NEW_VALUE && !trimmedName) {
      setErrorMessage(t('books:handoff.nameRequired'));
      return;
    }

    setIsSaving(true);
    try {
      const plan = await commitHandoffReconciled(store, {
        selectedId,
        newName: trimmedName,
        newWorksetId: uuidv4(),
        item: reconcileItemRestriction(item, metadata),
      });
      if (!plan) return;
      setToast({ type: 'success', i18nKey: 'scriptorium:toast.documentAdded' });
      if (mountedRef.current) {
        setCompleted({ worksetId: plan.worksetId, worksetName: plan.worksetName });
      }
    } catch {
      if (mountedRef.current) setErrorMessage(t('books:handoff.storageFailed'));
    } finally {
      if (mountedRef.current) setIsSaving(false);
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
            isSaving={isSaving}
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
            onSubmit={(event) => void handleConfirm(event)}
          />
        )}
      </div>
    </Modal>
  );
};
