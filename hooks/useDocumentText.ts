import { useCallback, useEffect, useRef, useState } from 'react';
import { useWorksets } from '@/hooks/useWorksets';
import { ArchiveServiceError, getItemPlainText } from '@/services/archiveService';
import type { WorksetDocument } from '@/types';
import { SERVICE_I18N } from '@/types/archiveSchemas';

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

/** The text of a saved document. Books that can only be borrowed are not asked for. */
export function useDocumentText(document: WorksetDocument) {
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
