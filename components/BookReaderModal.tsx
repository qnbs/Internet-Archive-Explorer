import { useSetAtom } from 'jotai';
import { ExternalLink } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { useLanguage } from '@/hooks/useLanguage';
import { modalAtom } from '@/store/app';
import type { ArchiveItemSummary } from '@/types';
import { Spinner } from './Spinner';
import { Modal } from './ui/Modal';

interface BookReaderModalProps {
  item: ArchiveItemSummary;
  isRestricted?: boolean;
  onClose: () => void;
}

export const BookReaderModal: React.FC<BookReaderModalProps> = ({
  item,
  isRestricted,
  onClose,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const { t } = useLanguage();
  const setModal = useSetAtom(modalAtom);

  const restricted = isRestricted ?? item['access-restricted-item'] === 'true';
  const encodedId = encodeURIComponent(item.identifier);
  const embedUrl = `https://archive.org/embed/${encodedId}`;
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
          <p className="min-w-0 flex-1">
            {t(restricted ? 'modals:bookReader.restrictedHint' : 'modals:bookReader.hint')}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setModal({ type: 'addToScriptorium', item })}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-wall-line px-3 py-1.5 font-semibold text-on-wall hover:bg-wall-line/40 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-brand-bright"
            >
              <Icon name="scriptorium" className="h-4 w-4" />
              <span>{t('books:handoff.action')}</span>
            </button>
            <a
              href={detailsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-wall-line px-3 py-1.5 font-semibold text-on-wall hover:bg-wall-line/40 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-brand-bright"
            >
              <span>{t('modals:bookReader.openOriginal')}</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      }
    >
      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4">
          <Spinner size="lg" />
          <p className="text-white/80">{t('common:loading')}</p>
        </div>
      )}
      <iframe
        src={embedUrl}
        className={`block h-full w-full border-0 transition-opacity duration-500 motion-reduce:transition-none ${isLoading ? 'opacity-0' : 'opacity-100'}`}
        title={t('modals:bookReader.frame', { title: item.title })}
        onLoad={() => setIsLoading(false)}
        allowFullScreen
      />
    </Modal>
  );
};
