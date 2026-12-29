import type React from 'react';
import { useState } from 'react';
import { MediaObject } from '@/components/icons/MediaObject';
import type { ArchiveItemSummary } from '@/types';
import { getArchiveThumbnailUrl, isArchiveTemple } from '@/utils/imageUtils';
import { kindOf, OBJECT_OF_KIND } from './finds';

const SLEEVE_COLORS = [
  'bg-brand-body text-brand-label',
  'bg-brand-stripe text-brand-ink',
  'bg-brand-label text-brand-ink',
  'bg-brand-bright text-brand-ink',
];

/** The same item always gets the same color. */
const sleeveColor = (identifier: string): string => {
  const sum = [...identifier].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  return SLEEVE_COLORS[sum % SLEEVE_COLORS.length];
};

type CoverItem = Pick<ArchiveItemSummary, 'identifier' | 'title' | 'mediatype'>;

/** Drawn when the archive has no picture. Shows no temple and no random photo. */
const Sleeve: React.FC<{ item: CoverItem; isSmall: boolean }> = ({ item, isSmall }) => (
  <span className={`absolute inset-0 overflow-hidden ${sleeveColor(item.identifier)}`}>
    {!isSmall && (
      <span className="m-3 line-clamp-4 break-words font-title text-[15px] font-bold leading-[1.12]">
        {item.title}
      </span>
    )}
    <MediaObject
      name={OBJECT_OF_KIND[kindOf(item)]}
      className={`absolute ${isSmall ? 'inset-1 h-[calc(100%-8px)] w-[calc(100%-8px)]' : '-bottom-2 -right-3 w-3/5 max-w-28'}`}
    />
  </span>
);

/** The picture of a find. Decorative: the title always stands next to it. */
export const Cover: React.FC<{
  item: CoverItem;
  /** For list rows: the drawn sleeve shows only its object, because a title would not fit. */
  isSmall?: boolean;
  /** Shows the whole picture with a frame instead of filling the space. */
  isWhole?: boolean;
  className?: string;
}> = ({ item, isSmall = false, isWhole = false, className = '' }) => {
  const [missingFor, setMissingFor] = useState<string | null>(null);
  return (
    <span aria-hidden="true" className={`relative block overflow-hidden bg-brand-ink ${className}`}>
      {missingFor === item.identifier ? (
        <Sleeve item={item} isSmall={isSmall} />
      ) : (
        <img
          src={getArchiveThumbnailUrl(item.identifier)}
          alt=""
          loading="lazy"
          className={`h-full w-full ${isWhole ? 'object-contain' : 'object-cover'}`}
          onLoad={({ currentTarget }) =>
            isArchiveTemple(currentTarget) && setMissingFor(item.identifier)
          }
          onError={() => setMissingFor(item.identifier)}
        />
      )}
    </span>
  );
};
