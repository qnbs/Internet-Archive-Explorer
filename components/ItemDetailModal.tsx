import { Maximize2, Minimize2 } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { ItemDetailProvider, useItemDetailContext } from '@/contexts/ItemDetailContext';
import { useLanguage } from '@/hooks/useLanguage';
import type { ArchiveItemSummary } from '@/types';
import { ItemDetailLayout } from './ItemDetailLayout';
import { creditLine } from './shelf/finds';
import { Modal } from './ui/Modal';

interface ItemDetailModalProps {
  item: ArchiveItemSummary;
  onClose: () => void;
  onCreatorSelect: (creator: string) => void;
  onUploaderSelect: (searchUploader: string) => void;
  onEmulate: (item: ArchiveItemSummary) => void;
}

const ItemDetailModalContent: React.FC<Omit<ItemDetailModalProps, 'item'>> = ({
  onClose,
  ...actions
}) => {
  const [isLarge, setIsLarge] = useState(false);
  const { t } = useLanguage();
  const { item, metadata } = useItemDetailContext();
  const sizeLabel = t(isLarge ? 'modals:theaterModeOff' : 'modals:theaterModeOn');
  const SizeIcon = isLarge ? Minimize2 : Maximize2;

  return (
    <Modal
      title={item.title}
      subtitle={creditLine(item, metadata)}
      onClose={onClose}
      size={isLarge ? 'full' : 'lg'}
      actions={
        <button
          type="button"
          onClick={() => setIsLarge((large) => !large)}
          aria-pressed={isLarge}
          aria-label={sizeLabel}
          title={sizeLabel}
          className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-md hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board sm:inline-flex"
        >
          <SizeIcon className="h-5 w-5" aria-hidden />
        </button>
      }
    >
      <ItemDetailLayout onClose={onClose} {...actions} />
    </Modal>
  );
};

export const ItemDetailModal: React.FC<ItemDetailModalProps> = ({ item, ...props }) => (
  <ItemDetailProvider item={item}>
    <ItemDetailModalContent {...props} />
  </ItemDetailProvider>
);
