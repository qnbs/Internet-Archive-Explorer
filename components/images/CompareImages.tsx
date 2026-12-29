import { RefreshCw, ZoomIn, ZoomOut } from 'lucide-react';
import type React from 'react';
import { useMemo, useState } from 'react';
import { ImageStage } from '@/components/ImageStage';
import { creditOf } from '@/components/shelf/finds';
import { ChoiceField } from '@/components/ui/ChoiceField';
import { Modal } from '@/components/ui/Modal';
import { useImageKeys } from '@/hooks/useImageKeys';
import { type ImageViewer, useImageViewer } from '@/hooks/useImageViewer';
import { useItemMetadata } from '@/hooks/useItemMetadata';
import { useLanguage } from '@/hooks/useLanguage';
import type { ArchiveItemSummary } from '@/types';
import { bestImageUrl } from '@/utils/imageUtils';

interface SideProps {
  label: string;
  item: ArchiveItemSummary;
  items: readonly ArchiveItemSummary[];
  viewer: ImageViewer;
  isSilent: boolean;
  onPick: (identifier: string) => void;
}

const Side: React.FC<SideProps> = ({ label, item, items, viewer, isSilent, onPick }) => {
  const { data } = useItemMetadata(item.identifier);
  const options = items.map((one) => ({
    value: one.identifier,
    label: [one.title, creditOf(one)].filter(Boolean).join(', '),
  }));
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
      <ChoiceField value={item.identifier} options={options} aria-label={label} onPick={onPick} />
      <ImageStage
        identifier={item.identifier}
        // The small picture of the archive stands in until the large one is known.
        imageUrl={bestImageUrl(data?.files, item.identifier)}
        alt={item.title}
        viewer={viewer}
        hasToolbar={false}
        isSilent={isSilent}
        className="min-h-[120px] flex-1 rounded"
      />
    </div>
  );
};

interface CompareImagesProps {
  title: string;
  /** At least two. */
  items: readonly ArchiveItemSummary[];
  onClose: () => void;
}

/** Two pictures next to each other. Buttons and keys work on both, the mouse on one of them. */
export const CompareImages: React.FC<CompareImagesProps> = ({ title, items, onClose }) => {
  const { t } = useLanguage();
  const [picked, setPicked] = useState([items[0].identifier, items[1].identifier]);
  const first = useImageViewer();
  const second = useImageViewer();
  const viewers = useMemo(() => [first, second], [first, second]);
  useImageKeys(viewers);

  const pick = (side: number, identifier: string) => {
    if (picked[side] === identifier) return;
    // The picture of the other side changes places, so there are always two different ones.
    if (picked.includes(identifier)) {
      setPicked([picked[1], picked[0]]);
      for (const viewer of viewers) viewer.reset();
      return;
    }
    setPicked(picked.map((old, index) => (index === side ? identifier : old)));
    viewers[side].reset();
  };
  const itemOf = (identifier: string) =>
    items.find((item) => item.identifier === identifier) ?? items[0];
  const controls = [
    {
      label: t('common:imageViewer.zoomIn'),
      act: (one: ImageViewer) => one.zoomIn(),
      Icon: ZoomIn,
    },
    {
      label: t('common:imageViewer.zoomOut'),
      act: (one: ImageViewer) => one.zoomOut(),
      Icon: ZoomOut,
    },
    {
      label: t('common:imageViewer.resetView'),
      act: (one: ImageViewer) => one.reset(),
      Icon: RefreshCw,
    },
  ];

  return (
    <Modal
      // The buttons leave no room for it on the smallest phones. Below, the pictures say their names.
      title={<span className="max-[359px]:sr-only">{title}</span>}
      size="full"
      onClose={onClose}
      bodyClassName="flex flex-col gap-3 p-3 sm:flex-row"
      subtitle={<span className="max-sm:hidden">{t('imagesHub:compare.hint')}</span>}
      actions={controls.map(({ label, act, Icon }) => (
        <button
          key={label}
          type="button"
          aria-label={label}
          title={label}
          onClick={() => viewers.forEach(act)}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-2 focus-visible:outline-board"
        >
          <Icon className="h-5 w-5" aria-hidden />
        </button>
      ))}
    >
      {viewers.map((viewer, side) => (
        <Side
          key={side === 0 ? 'first' : 'second'}
          label={t(side === 0 ? 'imagesHub:compare.first' : 'imagesHub:compare.second')}
          item={itemOf(picked[side])}
          items={items}
          viewer={viewer}
          // Buttons and keys work on both, once is enough to hear about it.
          isSilent={side === 1}
          onPick={(identifier) => pick(side, identifier)}
        />
      ))}
    </Modal>
  );
};
