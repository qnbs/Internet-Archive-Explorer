import type React from 'react';
import { useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import type { ArchiveItemSummary } from '@/types';
import { Spinner } from './Spinner';
import { Modal } from './ui/Modal';

interface BookReaderModalProps {
  item: ArchiveItemSummary;
  onClose: () => void;
}

export const BookReaderModal: React.FC<BookReaderModalProps> = ({ item, onClose }) => {
  const [isLoading, setIsLoading] = useState(true);
  const { t } = useLanguage();

  const embedUrl = `https://archive.org/embed/${item.identifier}`;

  return (
    <Modal
      title={item.title}
      onClose={onClose}
      size="full"
      tone="media"
      closeLabel={t('common:closeReader')}
      bodyClassName="relative"
    >
      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4">
          <Spinner size="lg" />
          <p className="text-gray-300">{t('common:loading')}</p>
        </div>
      )}
      <iframe
        src={embedUrl}
        className={`block h-full w-full border-0 transition-opacity duration-500 motion-reduce:transition-none ${isLoading ? 'opacity-0' : 'opacity-100'}`}
        title={`Book reader for ${item.title}`}
        onLoad={() => setIsLoading(false)}
        allowFullScreen
      />
    </Modal>
  );
};
