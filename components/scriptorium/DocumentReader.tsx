import { ArrowLeft } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LoadFailed } from '@/components/ui/LoadFailed';

import { useLanguage } from '@/hooks/useLanguage';
import { useWorksets } from '@/hooks/useWorksets';
import { getItemPlainText } from '@/services/archiveService';
import type { WorksetDocument } from '@/types';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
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

export const DocumentReader: React.FC<DocumentReaderProps> = ({ document, onBack }) => {
  const { t } = useLanguage();

  const [textContent, setTextContent] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const { notes, edit } = useDocumentNotes(document);
  const loadText = useCallback(() => {
    setIsLoading(true);
    getItemPlainText(document.identifier)
      .then((text) => {
        setTextContent(text);
        setError(null);
      })
      .catch(setError)
      .finally(() => setIsLoading(false));
  }, [document.identifier]);
  useEffect(() => {
    setError(null);
    loadText();
  }, [loadText]);

  const renderContent = () => {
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
          onRetry={loadText}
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
