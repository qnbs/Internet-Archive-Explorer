import { useSetAtom } from 'jotai';
import React from 'react';
import { ItemLanguages } from '@/components/ui/ItemLanguages';
import { useLanguage } from '@/hooks/useLanguage';
import { selectItemAtom } from '@/store/app';
import type { ArchiveItemSummary } from '@/types';
import { accessLabel } from '@/utils/bookLending';
import { difficultiesOf } from '@/utils/difficultMaterial';
import { Cover } from './Cover';
import { creditOf, type FindKind, kindOf } from './finds';
import { KindLabel } from './KindLabel';
import { SaveButton } from './SaveButton';

/** All covers of a shelf are equally high; the width shows what kind of find it is. */
export const WIDTHS: Readonly<Record<FindKind, string>> = {
  film: 'w-[208px] md:w-[248px] compact:w-[156px] compact:md:w-[186px]',
  web: 'w-[208px] md:w-[248px] compact:w-[156px] compact:md:w-[186px]',
  game: 'w-[176px] md:w-[216px] compact:w-[132px] compact:md:w-[162px]',
  audio: 'w-[148px] md:w-[178px] compact:w-[112px] compact:md:w-[134px]',
  image: 'w-[148px] md:w-[178px] compact:w-[112px] compact:md:w-[134px]',
  collection: 'w-[148px] md:w-[178px] compact:w-[112px] compact:md:w-[134px]',
  book: 'w-[122px] md:w-[142px] compact:w-[96px] compact:md:w-[110px]',
};

export const COVER_HEIGHT = 'h-[148px] md:h-[178px] compact:h-[112px] compact:md:h-[134px]';

interface FindCardProps {
  item: ArchiveItemSummary;
  /** In a grid the column sets the width, and the find can be saved right away. */
  isInGrid?: boolean;
}

/** A find on a shelf: cover, shelf edge with label, title, author and year. */
export const FindCard: React.FC<FindCardProps> = React.memo(({ item, isInGrid = false }) => {
  const { t, language } = useLanguage();
  const selectItem = useSetAtom(selectItemAtom);
  const kind = kindOf(item);
  const width = isInGrid ? 'w-full' : WIDTHS[kind];
  const labels = [accessLabel(item), difficultiesOf(item).length > 0 && 'withNote'].filter(Boolean);
  return (
    <article className="relative h-full">
      <button
        type="button"
        onClick={() => selectItem(item)}
        className="group flex h-full w-full flex-col items-stretch justify-start text-left focus-visible:outline-none"
      >
        <span className="block px-2">
          <Cover
            item={item}
            className={`rounded-t ${COVER_HEIGHT} ${width} group-focus-visible:outline group-focus-visible:outline-[3px] group-focus-visible:outline-offset-2 group-focus-visible:outline-board`}
          />
        </span>
        <span
          className={`flex flex-wrap items-start gap-x-2 border-t-[3px] border-board pl-2 ${isInGrid ? 'pr-11' : `pr-2 ${width} box-content`}`}
        >
          <KindLabel kind={kind} />
          {labels.map((label) => (
            <span
              key={String(label)}
              className="whitespace-nowrap pt-1 text-[13px] leading-none text-soft"
            >
              {t(`itemCard:${label}`)}
            </span>
          ))}
        </span>
        <span className={`block px-2 pt-1.5 ${isInGrid ? '' : `${width} box-content`}`}>
          <span
            title={item.title}
            className={`line-clamp-2 break-words font-semibold leading-snug text-ink group-hover:underline ${isInGrid ? 'pr-9' : ''}`}
          >
            {item.title}
          </span>
          <span className="line-clamp-1 break-all text-sm text-soft">{creditOf(item)}</span>
          <ItemLanguages value={item.language} />
          {isInGrid && typeof item.downloads === 'number' && (
            <span className="block text-sm text-soft">
              {t('itemCard:views', {
                count: item.downloads,
                formattedCount: item.downloads.toLocaleString(language, { notation: 'compact' }),
              })}
            </span>
          )}
        </span>
      </button>
      {isInGrid && (
        <SaveButton
          item={item}
          className="absolute right-1 top-[151px] md:top-[181px] compact:top-[115px] compact:md:top-[137px]"
        />
      )}
    </article>
  );
});
FindCard.displayName = 'FindCard';
