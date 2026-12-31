import { useAtom } from 'jotai';
import React, { lazy, Suspense } from 'react';
import { IsKnownToHistory } from '@/hooks/useModalFocusTrap';
import { useNavigation } from '@/hooks/useNavigation';
import type { ArchiveItemSummary } from '@/types';
import { loadPart } from '@/utils/loadPart';
import { withTexts } from '@/utils/withTexts';
import { type ModalState, modalAtom } from '../store';
import { ConfirmationModal } from './ConfirmationModal';
import HubErrorBoundary from './HubErrorBoundary';
import { PartFailed } from './PartFailed';
import { Spinner } from './Spinner';

const ItemDetailModal = lazy(() =>
  // Books can be borrowed and read from here.
  withTexts('books', () => import('./ItemDetailModal'))().then((module) => ({
    default: module.ItemDetailModal,
  })),
);
const ImageDetailModal = lazy(() =>
  // It names the source of the picture with the texts of that area.
  withTexts('imagesHub', () => import('./ImageDetailModal'))().then((module) => ({
    default: module.ImageDetailModal,
  })),
);
const EmulatorModal = lazy(() =>
  withTexts('gameCard', () => import('./EmulatorModal'))().then((module) => ({
    default: module.EmulatorModal,
  })),
);
const CommandPalette = lazy(() =>
  // It also finds single settings.
  withTexts(['commandPalette', 'settings'], () => import('./CommandPalette'))().then((module) => ({
    default: module.CommandPalette,
  })),
);
const BookReaderModal = lazy(() =>
  withTexts(['books', 'readAloud', 'scriptorium'], () => import('./BookReaderModal'))().then(
    (module) => ({
      default: module.BookReaderModal,
    }),
  ),
);
const AddToScriptoriumModal = lazy(() =>
  withTexts(['books', 'scriptorium'], () => import('./books/AddToScriptoriumModal'))().then(
    (module) => ({
      default: module.AddToScriptoriumModal,
    }),
  ),
);
const NewCollectionModal = lazy(() =>
  loadPart(() => import('./library/NewCollectionModal')).then((module) => ({
    default: module.NewCollectionModal,
  })),
);
const AddToCollectionModal = lazy(() =>
  loadPart(() => import('./library/AddToCollectionModal')).then((module) => ({
    default: module.AddToCollectionModal,
  })),
);
const AddTagsModal = lazy(() =>
  loadPart(() => import('./library/AddTagsModal')).then((module) => ({
    default: module.AddTagsModal,
  })),
);
const MagicOrganizeModal = lazy(() =>
  withTexts('settings', () => import('./library/MagicOrganizeModal'))().then((module) => ({
    default: module.MagicOrganizeModal,
  })),
);
const InstallModal = lazy(() =>
  withTexts('pwaModal', () => import('./modals/InstallModal'))().then((module) => ({
    default: module.InstallModal,
  })),
);

const ModalFallback: React.FC = () => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
    aria-hidden="true"
  >
    <Spinner size="lg" />
  </div>
);

const SIMPLE_MODALS: Partial<
  Record<ModalState['type'], React.ComponentType<{ onClose: () => void }>>
> = {
  commandPalette: CommandPalette,
  pwaInstall: InstallModal,
  newCollection: NewCollectionModal,
};

const BULK_ITEM_MODALS: Partial<
  Record<ModalState['type'], React.ComponentType<{ itemIds: string[]; onClose: () => void }>>
> = {
  addToCollection: AddToCollectionModal,
  addTags: AddTagsModal,
  magicOrganize: MagicOrganizeModal,
};

interface ModalHandlers {
  onClose: () => void;
  onCreatorSelect: (creator: string) => void;
  onUploaderSelect: (uploader: string) => void;
  onEmulate: (item: ArchiveItemSummary) => void;
}

const renderLazyModalContent = (modal: ModalState, handlers: ModalHandlers): React.ReactNode => {
  const SimpleModal = SIMPLE_MODALS[modal.type];
  if (SimpleModal) return <SimpleModal onClose={handlers.onClose} />;

  if ('itemIds' in modal) {
    const BulkModal = BULK_ITEM_MODALS[modal.type];
    return BulkModal ? <BulkModal itemIds={modal.itemIds} onClose={handlers.onClose} /> : null;
  }

  switch (modal.type) {
    case 'itemDetail':
      return (
        <ItemDetailModal
          item={modal.item}
          onClose={handlers.onClose}
          onCreatorSelect={handlers.onCreatorSelect}
          onUploaderSelect={handlers.onUploaderSelect}
          onEmulate={handlers.onEmulate}
        />
      );
    case 'imageDetail':
      return (
        <ImageDetailModal
          item={modal.item}
          onClose={handlers.onClose}
          onCreatorSelect={handlers.onCreatorSelect}
          onUploaderSelect={handlers.onUploaderSelect}
        />
      );
    case 'emulator':
      return <EmulatorModal item={modal.item} onClose={handlers.onClose} />;
    case 'bookReader':
      return (
        <BookReaderModal
          item={modal.item}
          isRestricted={modal.isRestricted}
          onClose={handlers.onClose}
        />
      );
    case 'addToScriptorium':
      return (
        <AddToScriptoriumModal
          item={modal.item}
          initialMetadata={modal.metadata}
          onClose={handlers.onClose}
        />
      );
    default:
      return null;
  }
};

export const ModalManager: React.FC = () => {
  const [modal, setModal] = useAtom(modalAtom);
  const navigation = useNavigation();

  if (modal.type === 'none') return null;

  const closeModal = () => setModal({ type: 'none' });

  if (modal.type === 'confirmation') {
    return (
      <IsKnownToHistory value>
        <ConfirmationModal
          {...modal.options}
          onConfirm={async () => {
            await modal.options.onConfirm();
            closeModal();
          }}
          onCancel={() => {
            modal.options.onCancel?.();
            closeModal();
          }}
        />
      </IsKnownToHistory>
    );
  }

  const content = renderLazyModalContent(modal, {
    onClose: closeModal,
    onCreatorSelect: (creator) => {
      closeModal();
      navigation.navigateToCreator(creator);
    },
    onUploaderSelect: (uploader) => {
      closeModal();
      navigation.navigateToUploader(uploader);
    },
    onEmulate: (item) => setModal({ type: 'emulator', item }),
  });

  return content ? (
    <IsKnownToHistory value>
      {/* A dialog that does not load costs only itself, and not the page behind it. */}
      <HubErrorBoundary key={modal.type} fallback={<PartFailed onClose={closeModal} />}>
        <Suspense fallback={<ModalFallback />}>{content}</Suspense>
      </HubErrorBoundary>
    </IsKnownToHistory>
  ) : null;
};
