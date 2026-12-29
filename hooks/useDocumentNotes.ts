import { useCallback, useEffect, useRef, useState } from 'react';
import { useWorksets } from '@/hooks/useWorksets';
import type { WorksetDocument } from '@/types';

/** Notes are stored a moment after typing, and at once when the document is closed. */
export function useDocumentNotes(document: WorksetDocument) {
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
