import type React from 'react';
import { useRef, useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import type { ArchiveItemSummary } from '@/types';
import { logger } from '@/utils/logger';
import { ExpandIcon, RefreshIcon } from './Icons';
import { Spinner } from './Spinner';
import { Modal } from './ui/Modal';

interface EmulatorModalProps {
  item: ArchiveItemSummary;
  onClose: () => void;
}

const HEADER_BUTTON =
  'inline-flex h-11 w-11 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500';

export const EmulatorModal: React.FC<EmulatorModalProps> = ({ item, onClose }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [remountKey, setRemountKey] = useState(0);
  const { t } = useLanguage();
  const stageRef = useRef<HTMLDivElement>(null);

  const embedUrl = `https://archive.org/embed/${item.identifier}`;

  const handleReset = () => {
    setIsLoading(true);
    setRemountKey((prev) => prev + 1);
  };

  const handleFullscreen = () => {
    stageRef.current?.requestFullscreen().catch((err) => {
      logger.error('Fullscreen request failed: ', err);
      // Fallback for browsers that don't support it well
      window.open(embedUrl, '_blank');
    });
  };

  return (
    <Modal
      title={item.title}
      onClose={onClose}
      size="full"
      tone="media"
      closeLabel={t('modals:emulator.close')}
      bodyClassName="flex flex-col"
      actions={
        <>
          <button
            type="button"
            onClick={handleReset}
            title={t('modals:emulator.reset')}
            aria-label={t('modals:emulator.reset')}
            className={HEADER_BUTTON}
          >
            <RefreshIcon className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={handleFullscreen}
            title={t('modals:emulator.fullscreen')}
            aria-label={t('modals:emulator.fullscreen')}
            className={HEADER_BUTTON}
          >
            <ExpandIcon className="h-5 w-5" />
          </button>
        </>
      }
    >
      <div ref={stageRef} className="relative min-h-[160px] flex-1 bg-black">
        {isLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4">
            <Spinner size="lg" />
            <p className="text-gray-300">{t('modals:emulator.loading')}</p>
          </div>
        )}
        <iframe
          key={remountKey}
          src={embedUrl}
          className={`absolute inset-0 h-full w-full border-0 transition-opacity duration-500 motion-reduce:transition-none ${isLoading ? 'opacity-0' : 'opacity-100'}`}
          title={`Emulator for ${item.title}`}
          onLoad={() => setIsLoading(false)}
          allowFullScreen
        />
      </div>
      <p className="shrink-0 px-4 py-1 text-center text-xs text-gray-300">
        {t('modals:emulator.providedBy')}{' '}
        <span className="hidden [@media(hover:hover)]:inline">
          {t('modals:emulator.escToExit')}
        </span>
      </p>
    </Modal>
  );
};
