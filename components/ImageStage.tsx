import type React from 'react';
import { useState } from 'react';
import type { ImageViewer } from '@/hooks/useImageViewer';
import { useLanguage } from '@/hooks/useLanguage';
import { logger } from '@/utils/logger';
import {
  DownloadIcon,
  ExpandIcon,
  RefreshIcon,
  RotateClockwiseIcon,
  RotateCounterClockwiseIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from './Icons';

const ViewerToolbar: React.FC<{
  viewer: ImageViewer;
  onDownload: () => void;
  onFullscreen: () => void;
}> = ({ viewer, onDownload, onFullscreen }) => {
  const { t } = useLanguage();
  const controls = [
    { label: t('common:imageViewer.zoomIn'), action: viewer.zoomIn, Icon: ZoomInIcon },
    { label: t('common:imageViewer.zoomOut'), action: viewer.zoomOut, Icon: ZoomOutIcon },
    {
      label: t('common:imageViewer.rotateRight'),
      action: viewer.rotateCW,
      Icon: RotateClockwiseIcon,
    },
    {
      label: t('common:imageViewer.rotateLeft'),
      action: viewer.rotateCCW,
      Icon: RotateCounterClockwiseIcon,
    },
    { label: t('common:imageViewer.resetView'), action: viewer.reset, Icon: RefreshIcon },
    { label: t('common:imageViewer.fullscreen'), action: onFullscreen, Icon: ExpandIcon },
    { label: t('common:imageViewer.download'), action: onDownload, Icon: DownloadIcon },
  ];

  return (
    <div className="absolute inset-x-0 bottom-2 z-10 mx-auto flex w-fit max-w-full flex-wrap items-center justify-center rounded-xl border border-white/20 bg-black/70 p-1 shadow-lg backdrop-blur-sm">
      {controls.map(({ label, action, Icon }) => (
        <button
          type="button"
          key={label}
          onClick={action}
          title={label}
          aria-label={label}
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
        >
          <Icon className="h-5 w-5" />
        </button>
      ))}
    </div>
  );
};

interface ImageStageProps {
  imageUrl: string;
  alt: string;
  viewer: ImageViewer;
  className?: string;
}

/** Image that can be zoomed, rotated and dragged. The caller must give it a height. */
export const ImageStage: React.FC<ImageStageProps> = ({
  imageUrl,
  alt,
  viewer,
  className = '',
}) => {
  const { t } = useLanguage();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const handleFullscreen = () =>
    viewer.stageRef.current?.requestFullscreen?.().catch((err) => logger.error(err));

  // Until the image is enlarged, a finger on it scrolls the dialog as expected.
  const touchAction = viewer.zoom > 1 ? 'none' : 'pan-y';

  return (
    <div
      ref={viewer.stageRef}
      className={`relative cursor-grab select-none overflow-hidden bg-gray-900 active:cursor-grabbing ${className}`}
      style={{ touchAction }}
      {...viewer.pointerHandlers}
    >
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {viewer.announcement}
      </div>
      {failedUrl === imageUrl ? (
        <div className="flex h-full w-full items-center justify-center p-4 text-center text-red-300">
          {t('common:imageViewer.loadingError')}
        </div>
      ) : (
        <img
          src={imageUrl}
          alt={alt}
          draggable={false}
          onError={() => setFailedUrl(imageUrl)}
          className="absolute inset-0 h-full w-full object-contain"
          style={{
            transform: `translate(${viewer.offset.x}px, ${viewer.offset.y}px) scale(${viewer.zoom}) rotate(${viewer.rotation}deg)`,
          }}
        />
      )}
      <ViewerToolbar
        viewer={viewer}
        onDownload={() => window.open(imageUrl, '_blank', 'noopener')}
        onFullscreen={handleFullscreen}
      />
    </div>
  );
};
