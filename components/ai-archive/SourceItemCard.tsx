import { useSetAtom } from 'jotai';
import React from 'react';
import { ArrowRightIcon } from '@/components/Icons';
import { useLanguage } from '@/hooks/useLanguage';
import { modalAtom } from '@/store/app';
import type { ArchiveItemSummary } from '@/types';
import { getArchiveThumbnailUrl } from '@/utils/imageUtils';

interface SourceItemCardProps {
  source: ArchiveItemSummary;
}

export const SourceItemCard: React.FC<SourceItemCardProps> = ({ source }) => {
  const { t } = useLanguage();
  const setModal = useSetAtom(modalAtom);
  const thumbnailUrl = getArchiveThumbnailUrl(source.identifier);
  const creator = Array.isArray(source.creator) ? source.creator.join(', ') : source.creator;

  const handleClick = () => {
    setModal({ type: 'itemDetail', item: source });
  };

  return (
    <div className="mt-1">
      <h4 className="font-semibold text-gray-700 dark:text-gray-300 mb-2">
        {t('aiArchive:details.source')}
      </h4>
      <button
        onClick={handleClick}
        className="w-full flex items-center space-x-3 p-3 bg-gray-100 dark:bg-gray-900/50 hover:bg-gray-100 dark:hover:bg-gray-700/80 rounded-lg text-left transition-colors group"
      >
        <img
          src={thumbnailUrl}
          alt=""
          className="w-12 h-16 object-cover rounded-md flex-shrink-0 bg-gray-100 dark:bg-gray-700"
          loading="lazy"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            if (!target.src.includes('get-item-image.php')) {
              target.src = `https://archive.org/services/get-item-image.php?identifier=${source.identifier}`;
            }
          }}
        />
        <div className="flex-grow min-w-0">
          <h5 className="font-semibold text-gray-900 dark:text-white group-hover:text-accent-400 transition-colors truncate">
            {source.title}
          </h5>
          <p className="text-sm text-gray-600 dark:text-gray-400 truncate">{creator}</p>
        </div>
        <ArrowRightIcon className="w-5 h-5 text-gray-600 dark:text-gray-500 group-hover:text-accent-400 transition-colors flex-shrink-0" />
      </button>
    </div>
  );
};
