import { Download, Maximize, RefreshCw, RotateCcw, RotateCw, ZoomIn, ZoomOut } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { Spinner } from '@/components/Spinner';
import { useLanguage } from '@/hooks/useLanguage';
import type { ImageViewer } from '@/types';
import { logger } from '@/utils/logger';

const ViewerToolbar: React.FC<{
  viewer: ImageViewer;
  onDownload: () => void;
  onFullscreen: () => void;
}> = ({ viewer, onDownload, onFullscreen }) => {
  const { t } = useLanguage();
  const controls = [
    { label: t('common:imageViewer.zoomIn'), action: viewer.zoomIn, Icon: ZoomIn },
    { label: t('common:imageViewer.zoomOut'), action: viewer.zoomOut, Icon: ZoomOut },
    {
      label: t('common:imageViewer.rotateRight'),
      action: viewer.rotateCW,
      Icon: RotateCw,
    },
    {
      label: t('common:imageViewer.rotateLeft'),
      action: viewer.rotateCCW,
      Icon: RotateCcw,
    },
    { label: t('common:imageViewer.resetView'), action: viewer.reset, Icon: RefreshCw },
    { label: t('common:imageViewer.fullscreen'), action: onFullscreen, Icon: Maximize },
    { label: t('common:imageViewer.download'), action: onDownload, Icon: Download },
  ];

  return (
    <div className="absolute inset-x-0 bottom-2 z-10 mx-auto flex w-fit max-w-full flex-wrap items-center justify-center rounded-lg bg-brand-ink/90 p-1">
      {controls.map(({ label, action, Icon }) => (
        <button
          type="button"
          key={label}
          onClick={action}
          title={label}
          aria-label={label}
          className="inline-flex h-11 w-11 items-center justify-center rounded text-on-wall hover:bg-white/15 focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-2 focus-visible:outline-on-wall"
        >
          <Icon className="h-5 w-5" aria-hidden />
        </button>
      ))}
    </div>
  );
};

const Picture: React.FC<Pick<ImageStageProps, 'imageUrl' | 'alt' | 'viewer'>> = ({
  imageUrl,
  alt,
  viewer: { offset, zoom, rotation },
}) => {
  const { t } = useLanguage();
  const [failedUrl, setFailedUrl] = useState<string>();
  if (!imageUrl) {
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }
  if (failedUrl === imageUrl) {
    return (
      <div className="flex h-full w-full items-center justify-center p-4 text-center text-on-wall">
        {t('common:imageViewer.loadingError')}
      </div>
    );
  }
  return (
    <img
      src={imageUrl}
      alt={alt}
      draggable={false}
      onError={() => setFailedUrl(imageUrl)}
      className="absolute inset-0 h-full w-full object-contain"
      style={{
        transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom}) rotate(${rotation}deg)`,
      }}
    />
  );
};

interface ImageStageProps {
  /** Which find it shows. Another one must not leave the old picture standing while it loads. */
  identifier?: string;
  /** Not known yet while it is missing. */
  imageUrl?: string;
  alt: string;
  viewer: ImageViewer;
  /** Not needed where other buttons work on the picture. */
  hasToolbar?: boolean;
  /** Where another picture already says the same. */
  isSilent?: boolean;
  className?: string;
}

/** Image that can be zoomed, rotated and dragged. The caller must give it a height. */
export const ImageStage: React.FC<ImageStageProps> = ({
  identifier,
  imageUrl,
  alt,
  viewer,
  hasToolbar = true,
  isSilent = false,
  className = '',
}) => {
  const handleFullscreen = () =>
    viewer.stageRef.current?.requestFullscreen?.().catch((err) => logger.error(err));

  // Until the image is enlarged, a finger on it scrolls the dialog as expected.
  const touchAction = viewer.zoom > 1 ? 'none' : 'pan-y';

  return (
    <div
      ref={viewer.stageRef}
      className={`relative cursor-grab select-none overflow-hidden bg-brand-ink active:cursor-grabbing ${className}`}
      style={{ touchAction }}
      {...viewer.pointerHandlers}
    >
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {/* The key makes screen readers say the same words again when it happens again. */}
        {!isSilent && <span key={viewer.announcement.id}>{viewer.announcement.text}</span>}
      </div>
      <Picture key={identifier} imageUrl={imageUrl} alt={alt} viewer={viewer} />
      {hasToolbar && (
        <ViewerToolbar
          viewer={viewer}
          onDownload={() => window.open(imageUrl, '_blank', 'noopener')}
          onFullscreen={handleFullscreen}
        />
      )}
    </div>
  );
};
