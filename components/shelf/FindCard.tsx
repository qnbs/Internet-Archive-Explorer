import { useSetAtom } from 'jotai';
import React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { selectItemAtom } from '@/store/app';
import type { ArchiveItemSummary } from '@/types';
import { Cover } from './Cover';
import { creditOf, type FindKind, kindOf } from './finds';
import { KindLabel } from './KindLabel';

/** All covers of a shelf are equally high; the width shows what kind of find it is. */
const WIDTHS: Readonly<Record<FindKind, string>> = {
  film: 'w-[208px] md:w-[248px]',
  web: 'w-[208px] md:w-[248px]',
  game: 'w-[176px] md:w-[216px]',
  audio: 'w-[148px] md:w-[178px]',
  image: 'w-[148px] md:w-[178px]',
  collection: 'w-[148px] md:w-[178px]',
  book: 'w-[122px] md:w-[142px]',
};

export const COVER_HEIGHT = 'h-[148px] md:h-[178px]';

/** A find on a shelf: cover, shelf edge with label, title, author and year. */
export const FindCard: React.FC<{ item: ArchiveItemSummary }> = React.memo(({ item }) => {
  const { t } = useLanguage();
  const selectItem = useSetAtom(selectItemAtom);
  const kind = kindOf(item);
  const isRestricted = item['access-restricted-item'] === 'true';
  return (
    <button
      type="button"
      onClick={() => selectItem(item)}
      aria-label={t('itemCard:viewDetails', { title: item.title })}
      className="group flex h-full flex-col items-stretch justify-start text-left focus-visible:outline-none"
    >
      <span className="block px-2">
        <Cover
          item={item}
          className={`rounded-t ${COVER_HEIGHT} ${WIDTHS[kind]} group-focus-visible:outline group-focus-visible:outline-[3px] group-focus-visible:outline-offset-2 group-focus-visible:outline-board`}
        />
      </span>
      <span className="flex items-start gap-2 border-t-[3px] border-board px-2">
        <KindLabel kind={kind} />
        {isRestricted && (
          <span className="pt-1 text-[13px] leading-none text-soft">{t('itemCard:borrow')}</span>
        )}
      </span>
      <span className={`block px-2 pt-1.5 ${WIDTHS[kind]} box-content`}>
        <span
          title={item.title}
          className="line-clamp-2 break-words font-semibold leading-snug text-ink group-hover:underline"
        >
          {item.title}
        </span>
        <span className="line-clamp-1 break-all text-sm text-soft">{creditOf(item)}</span>
      </span>
    </button>
  );
});
FindCard.displayName = 'FindCard';
