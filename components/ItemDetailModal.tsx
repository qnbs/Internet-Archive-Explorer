import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { useState } from 'react';
import { ItemDetailProvider, useItemDetailContext } from '@/contexts/ItemDetailContext';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import {
  addLibraryItemAtom,
  libraryItemIdentifiersAtom,
  removeLibraryItemAtom,
} from '@/store/favorites';
import type { ArchiveItemSummary } from '@/types';
import { StarIcon } from './Icons';
import { ItemDetailLayout } from './ItemDetailLayout';
import { Modal } from './ui/Modal';

interface ItemDetailModalProps {
  item: ArchiveItemSummary;
  onClose: () => void;
  onCreatorSelect: (creator: string) => void;
  onUploaderSelect: (searchUploader: string) => void;
  onEmulate: (item: ArchiveItemSummary) => void;
}

const TheaterIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <svg
    className="w-5 h-5"
    fill={active ? 'currentColor' : 'none'}
    viewBox="0 0 24 24"
    stroke="currentColor"
    aria-hidden="true"
  >
    {active ? (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25"
      />
    ) : (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
      />
    )}
  </svg>
);

const ItemDetailModalContent: React.FC<Omit<ItemDetailModalProps, 'item'>> = ({
  onClose,
  onCreatorSelect,
  onUploaderSelect,
  onEmulate,
}) => {
  const [theaterMode, setTheaterMode] = useState(false);

  const { addToast } = useToast();
  const { t } = useLanguage();

  const libraryItemIdentifiers = useAtomValue(libraryItemIdentifiersAtom);
  const addLibraryItem = useSetAtom(addLibraryItemAtom);
  const removeLibraryItem = useSetAtom(removeLibraryItemAtom);
  const { item } = useItemDetailContext();

  const isFavorite = libraryItemIdentifiers.has(item.identifier);

  const handleFavoriteClick = () => {
    if (isFavorite) {
      removeLibraryItem(item.identifier);
      addToast(t('favorites:removed'), 'info');
    } else {
      addLibraryItem(item);
      addToast(t('favorites:added'), 'success');
    }
  };

  const theaterLabel = theaterMode ? t('modals:theaterModeOff') : t('modals:theaterModeOn');

  return (
    <Modal
      title={item.title}
      onClose={onClose}
      size={theaterMode ? 'full' : 'lg'}
      leading={
        <button
          type="button"
          onClick={handleFavoriteClick}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-500 transition-colors hover:text-yellow-500 dark:text-gray-300"
          aria-label={isFavorite ? t('itemCard:removeFavorite') : t('itemCard:addFavorite')}
        >
          <StarIcon filled={isFavorite} className="h-6 w-6" />
        </button>
      }
      actions={
        <button
          type="button"
          onClick={() => setTheaterMode((v) => !v)}
          aria-pressed={theaterMode}
          aria-label={theaterLabel}
          title={theaterLabel}
          className={`hidden h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-colors sm:inline-flex ${
            theaterMode
              ? 'bg-accent-500/20 text-accent-700 dark:text-accent-300'
              : 'text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white'
          }`}
        >
          <TheaterIcon active={theaterMode} />
        </button>
      }
    >
      <ItemDetailLayout
        onCreatorSelect={onCreatorSelect}
        onUploaderSelect={onUploaderSelect}
        onEmulate={onEmulate}
        onClose={onClose}
      />
    </Modal>
  );
};

export const ItemDetailModal: React.FC<ItemDetailModalProps> = (props) => (
  <ItemDetailProvider item={props.item}>
    <ItemDetailModalContent {...props} />
  </ItemDetailProvider>
);
