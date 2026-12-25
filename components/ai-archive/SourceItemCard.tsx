import { useSetAtom } from 'jotai';
import type React from 'react';
import { Cover } from '@/components/shelf/Cover';
import { creditOf } from '@/components/shelf/finds';
import { modalAtom } from '@/store/app';
import type { ArchiveItemSummary } from '@/types';

/** The find that a text is about. */
export const SourceItemCard: React.FC<{ source: ArchiveItemSummary }> = ({ source }) => {
  const setModal = useSetAtom(modalAtom);
  return (
    <button
      type="button"
      onClick={() => setModal({ type: 'itemDetail', item: source })}
      className="flex w-full items-center gap-3 rounded-md border-2 border-transparent p-2 text-left hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-board"
    >
      <Cover item={source} isSmall className="h-16 w-12 shrink-0 rounded" />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 break-words font-semibold leading-snug">{source.title}</span>
        <span className="line-clamp-1 break-all text-sm text-soft">{creditOf(source)}</span>
      </span>
    </button>
  );
};
