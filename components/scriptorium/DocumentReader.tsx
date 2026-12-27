import { ArrowLeft, ExternalLink, RefreshCw } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { LoadFailed } from '@/components/ui/LoadFailed';

import { useLanguage } from '@/hooks/useLanguage';
import { useWorksets } from '@/hooks/useWorksets';
import { ArchiveServiceError, getItemPlainText } from '@/services/archiveService';
import type { WorksetDocument } from '@/types';
import { SERVICE_I18N } from '@/types/archiveSchemas';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
import { buildArchiveDetailsUrl } from '@/utils/bookLending';
import { buildHighlightSegments } from '@/utils/literalTextSearch';
import { RichTextEditor } from '../RichTextEditor';
import { Spinner } from '../Spinner';
import { AnalysisToolbar } from './AnalysisToolbar';
import { DocumentSearchBar } from './DocumentSearchBar';
import { ResizablePanel } from './ResizablePanel';

interface DocumentReaderProps {
  document: WorksetDocument;
  onBack: () => void; // For mobile view
}

const HighlightedPlainText: React.FC<{ text: string; query: string }> = ({ text, query }) => {
  const segments = useMemo(() => buildHighlightSegments(text, query), [text, query]);

  return (
    <>
      {segments.map((segment) =>
        segment.highlight ? (
          <mark
            key={`${segment.start}-${segment.text}`}
            data-match-index={segment.start}
            className="bg-label text-label-ink"
          >
            {segment.text}
          </mark>
        ) : (
          <React.Fragment key={`${segment.start}-${segment.text}`}>{segment.text}</React.Fragment>
        ),
      )}
    </>
  );
};

function useDocumentNotes(document: WorksetDocument) {
  const { updateDocumentNotes } = useWorksets();
  const [notes, setNotes] = useState(document.notes);
  const draft = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const flush = useCallback(() => {
    clearTimeout(timer.current);
    if (draft.current === null) return;
    const pending = draft.current;
    draft.current = null;
    updateDocumentNotes({
      worksetId: document.worksetId,
      documentId: document.identifier,
      notes: pending,
    });
  }, [document.worksetId, document.identifier, updateDocumentNotes]);
  useEffect(() => flush, [flush]);
  useEffect(() => {
    if (draft.current === null) setNotes(document.notes);
  }, [document.notes]);
  function edit(value: string) {
    setNotes(value);
    draft.current = value;
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 1000);
  }
  return { notes, edit };
}

const isLockedArchiveError = (err: unknown): boolean =>
  err instanceof ArchiveServiceError && err.i18nKey === SERVICE_I18N.archive.locked;

interface DocumentTextState {
  textContent: string | null;
  isLoading: boolean;
  error: unknown;
  isRestrictedNotice: boolean;
}

const initialTextState = (restricted: boolean): DocumentTextState => ({
  textContent: null,
  isLoading: !restricted,
  error: null,
  isRestrictedNotice: restricted,
});

const toLoadingState = (prev: DocumentTextState): DocumentTextState => ({
  ...prev,
  isLoading: true,
  error: null,
});

const toErrorState = (err: unknown): DocumentTextState => {
  const locked = isLockedArchiveError(err);
  return {
    textContent: null,
    isLoading: false,
    error: locked ? null : err,
    isRestrictedNotice: locked,
  };
};

const toSuccessState = (textContent: string): DocumentTextState => ({
  textContent,
  isLoading: false,
  error: null,
  isRestrictedNotice: false,
});

const beginAbortableRequest = (
  abortRef: { current: AbortController | null },
  seqRef: { current: number },
) => {
  abortRef.current?.abort();
  const controller = new AbortController();
  abortRef.current = controller;
  const seq = ++seqRef.current;
  return {
    signal: controller.signal,
    isCurrent: () => !controller.signal.aborted && seqRef.current === seq,
  };
};

const clearLocalRestriction = (
  worksetId: string,
  documentId: string,
  isLocallyRestricted: boolean,
  update?: (params: { worksetId: string; documentId: string; restricted: boolean }) => void,
) => {
  if (isLocallyRestricted) {
    update?.({ worksetId, documentId, restricted: false });
  }
};

function useDocumentText(document: WorksetDocument) {
  const { updateDocumentRestriction } = useWorksets();
  const isLocallyRestricted = document['access-restricted-item'] === 'true';
  const [state, setState] = useState<DocumentTextState>(() =>
    initialTextState(isLocallyRestricted),
  );
  const abortRef = useRef<AbortController | null>(null);
  const seqRef = useRef(0);
  const loadedIdRef = useRef<string | null>(null);

  const loadText = useCallback(
    (forceRefresh = false) => {
      const { signal, isCurrent } = beginAbortableRequest(abortRef, seqRef);
      setState(toLoadingState);

      getItemPlainText(document.identifier, { signal, forceRefresh })
        .then((text) => {
          if (!isCurrent()) return;
          loadedIdRef.current = document.identifier;
          setState(toSuccessState(text));
          clearLocalRestriction(
            document.worksetId,
            document.identifier,
            isLocallyRestricted,
            updateDocumentRestriction,
          );
        })
        .catch((err: unknown) => {
          if (isCurrent()) setState(toErrorState(err));
        });
    },
    [document.identifier, document.worksetId, isLocallyRestricted, updateDocumentRestriction],
  );

  useEffect(() => {
    if (loadedIdRef.current === document.identifier) return;
    loadedIdRef.current = null;
    setState(initialTextState(isLocallyRestricted));
    if (isLocallyRestricted) {
      abortRef.current?.abort();
      seqRef.current += 1;
    } else {
      loadText(false);
    }
    return () => abortRef.current?.abort();
  }, [document.identifier, isLocallyRestricted, loadText]);

  return { ...state, loadText };
}

const RestrictedDocumentNotice: React.FC<{
  identifier: string;
  isChecking: boolean;
  onRecheck: () => void;
}> = ({ identifier, isChecking, onRecheck }) => {
  const { t } = useLanguage();
  const detailsUrl = buildArchiveDetailsUrl(identifier);

  return (
    <div className="flex h-full items-center justify-center p-6">
      <div className="max-w-md space-y-3 rounded-[10px] border-2 border-edge border-l-[6px] border-l-stripe bg-page p-4 text-sm text-ink">
        <p className="font-semibold text-ink">{t('scriptorium:reader.restrictedTitle')}</p>
        <p className="text-soft">{t('scriptorium:reader.restrictedDescription')}</p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {detailsUrl && (
            <a
              href={detailsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={SECONDARY_ACTION}
            >
              <span>{t('books:lending.checkOnArchive')}</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
          <button
            type="button"
            onClick={onRecheck}
            disabled={isChecking}
            className={`${SECONDARY_ACTION} disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <RefreshCw
              className={`h-4 w-4 ${isChecking ? 'animate-spin motion-reduce:animate-none' : ''}`}
              aria-hidden="true"
            />
            <span>{t('books:lending.refreshMetadata')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const DocumentReader: React.FC<DocumentReaderProps> = ({ document, onBack }) => {
  const { t } = useLanguage();
  const [searchState, setSearchState] = useState({ id: document.identifier, query: '' });
  const searchQuery = searchState.id === document.identifier ? searchState.query : '';
  const setSearchQuery = (query: string) => setSearchState({ id: document.identifier, query });
  const { notes, edit } = useDocumentNotes(document);
  const { textContent, isLoading, error, isRestrictedNotice, loadText } = useDocumentText(document);

  const renderContent = () => {
    if (isRestrictedNotice) {
      return (
        <RestrictedDocumentNotice
          identifier={document.identifier}
          isChecking={isLoading}
          onRecheck={() => loadText(true)}
        />
      );
    }
    if (isLoading && !error)
      return (
        <div className="flex justify-center items-center h-full">
          <Spinner />
        </div>
      );
    if (error) {
      return (
        <LoadFailed
          message={formatArchiveError(error, t)}
          isRetrying={isLoading}
          onRetry={() => loadText(false)}
        />
      );
    }
    if (textContent) {
      return (
        <div className="h-full flex flex-col">
          <div className="flex-grow p-4 overflow-y-auto text-sm leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">
            <HighlightedPlainText text={textContent} query={searchQuery} />
          </div>
          <DocumentSearchBar text={textContent} onSearch={setSearchQuery} />
        </div>
      );
    }
    return null;
  };

  const readerPanel = (
    <div className="h-full flex flex-col bg-raised text-ink rounded-lg overflow-hidden">
      <header className="flex-shrink-0 flex items-center justify-between flex-wrap gap-y-1 px-2 py-1 border-b border-line">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={onBack}
            aria-label={t('scriptorium:reader.backToDocumentList')}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-link hover:bg-page focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board lg:hidden"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <h2 className="truncate font-bold text-ink">{document.title}</h2>
        </div>
        {textContent && (
          <AnalysisToolbar
            key={document.identifier}
            document={document}
            textContent={textContent}
          />
        )}
      </header>
      {renderContent()}
    </div>
  );

  const notesPanel = (
    <div className="h-full flex flex-col bg-raised text-ink rounded-lg overflow-hidden">
      <header className="shrink-0 border-b border-line p-3">
        <h2 className="font-bold text-ink">{t('scriptorium:reader.notes')}</h2>
      </header>
      <RichTextEditor
        value={notes}
        onChange={edit}
        placeholder={t('scriptorium:reader.notesPlaceholder')}
        label={t('scriptorium:reader.notes')}
      />
    </div>
  );

  return <ResizablePanel panelA={readerPanel} panelB={notesPanel} />;
};
