import { useSetAtom } from 'jotai';
import { ExternalLink } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { useItemMetadata } from '@/hooks/useItemMetadata';
import { useLanguage } from '@/hooks/useLanguage';
import { usePlainText } from '@/hooks/usePlainText';
import { modalAtom } from '@/store/app';
import type { ArchiveFile, ArchiveItemSummary } from '@/types';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
import { hasLoosePictures, isTextOnly } from '@/utils/bookAvailability';
import { isItemRestricted } from '@/utils/bookLending';
import { Spinner } from './Spinner';
import { ReadableText } from './scriptorium/ReadableText';
import { LoadFailed } from './ui/LoadFailed';
import { Modal } from './ui/Modal';

interface BookReaderModalProps {
  item: ArchiveItemSummary;
  isRestricted?: boolean;
  onClose: () => void;
}

const FOOTER_ACTION =
  'inline-flex min-h-11 items-center gap-1.5 rounded-md border border-wall-line px-3 py-1.5 font-semibold text-on-wall hover:bg-wall-line/40 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-brand-bright';

/** The scanned pages, in the reader of the archive. */
const BookPages: React.FC<{ item: ArchiveItemSummary }> = ({ item }) => {
  const [isLoading, setIsLoading] = useState(true);
  const { t } = useLanguage();
  return (
    <>
      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4">
          <Spinner size="lg" />
          <p className="text-white/80">{t('common:loading')}</p>
        </div>
      )}
      <iframe
        src={`https://archive.org/embed/${encodeURIComponent(item.identifier)}`}
        className={`block h-full w-full border-0 transition-opacity duration-500 motion-reduce:transition-none ${isLoading ? 'opacity-0' : 'opacity-100'}`}
        title={t('modals:bookReader.frame', { title: item.title })}
        onLoad={() => setIsLoading(false)}
        allowFullScreen
      />
    </>
  );
};

/** The text of a book without scanned pages. */
const BookText: React.FC<Pick<ArchiveItemSummary, 'identifier' | 'title' | 'language'>> = ({
  identifier,
  title,
  language,
}) => {
  const { t } = useLanguage();
  const { data: text, error, isFetching, refetch } = usePlainText(identifier);
  const renderText = () => {
    if (text) {
      return <ReadableText identifier={identifier} title={title} text={text} language={language} />;
    }
    if (error) {
      return (
        <LoadFailed
          message={formatArchiveError(error, t)}
          isRetrying={isFetching}
          onRetry={() => void refetch()}
        />
      );
    }
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  };
  return (
    <div className="h-full bg-page text-ink" aria-busy={isFetching}>
      {renderText()}
    </div>
  );
};

/** Between the text of a book and the pictures that lie next to it. */
const PicturesSwitch: React.FC<{ isText: boolean; onSwitch: () => void }> = ({
  isText,
  onSwitch,
}) => {
  const { t } = useLanguage();
  return (
    <button type="button" onClick={onSwitch} className={FOOTER_ACTION}>
      <Icon name={isText ? 'image' : 'books'} className="h-4 w-4" />
      <span>{t(isText ? 'modals:bookReader.toPictures' : 'modals:bookReader.toText')}</span>
    </button>
  );
};

/** Stays when it is covered, so that the place in the text and the search in it stay too. */
const Layer: React.FC<{ isShown: boolean; children: React.ReactNode }> = ({
  isShown,
  children,
}) => <div className={`absolute inset-0 ${isShown ? '' : 'invisible'}`}>{children}</div>;

/** Whether the text or the pages are shown. Pictures only load once somebody asks for them. */
const useBookView = (files?: ArchiveFile[]) => {
  const [pictures, setPictures] = useState<'unopened' | 'shown' | 'hidden'>('unopened');
  const hasText = isTextOnly(files);
  const isText = hasText && pictures !== 'shown';
  return {
    isText,
    hasText,
    hasPages: !hasText || pictures !== 'unopened',
    hasSwitch: hasText && hasLoosePictures(files),
    onSwitch: () => setPictures(isText ? 'shown' : 'hidden'),
  };
};

const hintFor = (isRestricted: boolean, isText: boolean) => {
  if (isRestricted) return 'restrictedHint';
  return isText ? 'textHint' : 'hint';
};

export const BookReaderModal: React.FC<BookReaderModalProps> = ({
  item,
  isRestricted,
  onClose,
}) => {
  const { t } = useLanguage();
  const setModal = useSetAtom(modalAtom);

  const { data: metadata } = useItemMetadata(item.identifier);
  // The full record is newer than what the place knew from which the book was opened.
  const restricted = metadata
    ? isItemRestricted(item, metadata)
    : (isRestricted ?? isItemRestricted(item));
  const files = restricted ? undefined : metadata?.files;
  const { isText, hasText, hasPages, hasSwitch, onSwitch } = useBookView(files);
  const hint = hintFor(restricted, isText);
  const encodedId = encodeURIComponent(item.identifier);
  const detailsUrl = `https://archive.org/details/${encodedId}`;

  return (
    <Modal
      title={item.title}
      onClose={onClose}
      size="full"
      tone="media"
      closeLabel={t('common:closeReader')}
      bodyClassName="relative"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2 text-sm text-on-wall-soft">
          <p className="min-w-0 flex-1">{t(`modals:bookReader.${hint}`)}</p>
          <div className="flex flex-wrap items-center gap-2">
            {hasSwitch && <PicturesSwitch isText={isText} onSwitch={onSwitch} />}
            <button
              type="button"
              onClick={() => setModal({ type: 'addToScriptorium', item })}
              className={FOOTER_ACTION}
            >
              <Icon name="scriptorium" className="h-4 w-4" />
              <span>{t('books:handoff.action')}</span>
            </button>
            <a
              href={detailsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={FOOTER_ACTION}
            >
              <span>{t('modals:bookReader.openOriginal')}</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      }
    >
      {hasText && (
        <Layer isShown={isText}>
          <BookText
            identifier={item.identifier}
            title={item.title}
            language={metadata?.metadata.language ?? item.language}
          />
        </Layer>
      )}
      {hasPages && (
        <Layer isShown={!isText}>
          <BookPages item={item} />
        </Layer>
      )}
    </Modal>
  );
};
