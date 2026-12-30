import { useAtomValue } from 'jotai';
import { ExternalLink, RefreshCw } from 'lucide-react';
import type React from 'react';
import { AIToolsTab } from '@/components/AIToolsTab';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { LoadFailed } from '@/components/ui/LoadFailed';
import { useDocumentNotes } from '@/hooks/useDocumentNotes';
import { useDocumentText } from '@/hooks/useDocumentText';
import { useLanguage } from '@/hooks/useLanguage';
import { enableAiFeaturesAtom } from '@/store/settings';
import type { WorksetDocument } from '@/types';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
import { buildArchiveDetailsUrl } from '@/utils/bookLending';
import { RichTextEditor } from '../RichTextEditor';
import { Spinner } from '../Spinner';
import { ReadableText } from './ReadableText';
import { ReaderPanes } from './ReaderPanes';

interface DocumentReaderProps {
  document: WorksetDocument;
  onBack: () => void; // For mobile view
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
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>{t('books:lending.refreshMetadata')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const DocumentReader: React.FC<DocumentReaderProps> = ({ document, onBack }) => {
  const { t } = useLanguage();
  const isAiEnabled = useAtomValue(enableAiFeaturesAtom);
  const { notes, edit } = useDocumentNotes(document);
  const { textContent, isLoading, error, isRestrictedNotice, loadText } = useDocumentText(document);
  const failure = error ? formatArchiveError(error, t) : null;

  const renderText = () => {
    if (isRestrictedNotice) {
      return (
        <RestrictedDocumentNotice
          identifier={document.identifier}
          isChecking={isLoading}
          onRecheck={() => loadText(true)}
        />
      );
    }
    if (failure) {
      return (
        <LoadFailed message={failure} isRetrying={isLoading} onRetry={() => loadText(false)} />
      );
    }
    if (isLoading) {
      return (
        <div className="flex h-full items-center justify-center">
          <Spinner />
        </div>
      );
    }
    return (
      textContent && (
        <ReadableText
          key={document.identifier}
          identifier={document.identifier}
          title={document.title}
          text={textContent}
          language={document.language}
        />
      )
    );
  };

  const aiTools = isRestrictedNotice ? (
    <p className="text-soft">{t('modals:details.restrictedAiNote')}</p>
  ) : (
    <AIToolsTab
      key={document.identifier}
      item={document}
      textContent={textContent}
      isLoadingText={isLoading && !failure}
      textError={failure}
      isRetrying={isLoading}
      onRetry={() => loadText(false)}
    />
  );

  return (
    <ReaderPanes
      title={document.title}
      onBack={onBack}
      text={renderText()}
      notes={
        <RichTextEditor
          value={notes}
          onChange={edit}
          placeholder={t('scriptorium:reader.notesPlaceholder')}
          label={t('scriptorium:reader.notes')}
          className="rounded-none border-0"
        />
      }
      aiTools={isAiEnabled && <div className="h-full overflow-y-auto p-4">{aiTools}</div>}
    />
  );
};
