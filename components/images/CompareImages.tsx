import { useQuery } from '@tanstack/react-query';
import { RefreshCw, ZoomIn, ZoomOut } from 'lucide-react';
import type React from 'react';
import { useMemo, useState } from 'react';
import { ImageStage } from '@/components/ImageStage';
import { creditOf } from '@/components/shelf/finds';
import { ChoiceField } from '@/components/ui/ChoiceField';
import { Modal } from '@/components/ui/Modal';
import { useImageKeys } from '@/hooks/useImageKeys';
import { type ImageViewer, useImageViewer } from '@/hooks/useImageViewer';
import { useLanguage } from '@/hooks/useLanguage';
import { getItemMetadata } from '@/services/archiveService';
import type { ArchiveItemSummary } from '@/types';
import { bestImageUrl } from '@/utils/imageUtils';

interface SideProps {
  label: string;
  item: ArchiveItemSummary;
  items: readonly ArchiveItemSummary[];
  viewer: ImageViewer;
  onPick: (identifier: string) => void;
}

const Side: React.FC<SideProps> = ({ label, item, items, viewer, onPick }) => {
  const { data, isLoading } = useQuery({
    queryKey: ['metadata', item.identifier],
    queryFn: ({ signal }) => getItemMetadata(item.identifier, { signal }),
  });
  const options = items.map((one) => ({
    value: one.identifier,
    label: [one.title, creditOf(one)].filter(Boolean).join(', '),
  }));
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
      <ChoiceField
        value={item.identifier}
        options={options}
        aria-label={label}
        onPick={(identifier) => {
          viewer.reset();
          onPick(identifier);
        }}
      />
      <ImageStage
        // The small picture of the archive stands in if the large one is not known.
        imageUrl={isLoading ? undefined : bestImageUrl(data?.files, item.identifier)}
        alt={item.title}
        viewer={viewer}
        hasToolbar={false}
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
          onPick={(identifier) =>
            setPicked((current) => current.map((old, index) => (index === side ? identifier : old)))
          }
        />
      ))}
    </Modal>
  );
};
