import { useAtomValue, useSetAtom } from 'jotai';
import { Pencil, Trash2 } from 'lucide-react';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { LabelHeading } from '@/components/shelf/LabelHeading';
import { EmptyState } from '@/components/ui/EmptyState';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { modalAtom } from '@/store/app';
import { deleteTagAtom, libraryItemsAtom, renameTagAtom } from '@/store/favorites';
import { type LibraryFilter, MAX_TAG_LENGTH } from '@/types';
import { takeLostFocus } from '@/utils/focus';
import { sameTags, type TagInsight, tagInsights } from '@/utils/tagInsights';
import { RenameForm } from './RenameForm';

const TOOL =
  'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-link hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board';

/** Asks before two tags become one, because nobody can take them apart again. */
const useMergeTags = () => {
  const { t } = useLanguage();
  const setModal = useSetAtom(modalAtom);
  const rename = useSetAtom(renameTagAtom);
  return (from: readonly string[], to: string) =>
    setModal({
      type: 'confirmation',
      options: {
        title: t('favorites:library.tagTools.mergeTitle', { tag: to }),
        message: t('favorites:library.tagTools.mergeText', { tags: from.join(', '), tag: to }),
        confirmLabel: t('favorites:library.tagTools.merge'),
        onConfirm: () => {
          for (const tag of from) rename({ from: tag, to });
        },
      },
    });
};

const SameTags: React.FC<{ groups: string[][] }> = ({ groups }) => {
  const { t } = useLanguage();
  const merge = useMergeTags();
  return (
    <section
      aria-labelledby="same-tags"
      className="space-y-3 rounded-lg border-2 border-line bg-raised p-4"
    >
      <h3 id="same-tags" className="font-bold">
        {t('favorites:library.tagTools.same')}
      </h3>
      <ul className="space-y-2">
        {groups.map(([main, ...others]) => (
          <li key={main} className="flex flex-wrap items-center justify-between gap-2">
            <span className="min-w-0 break-words">{[main, ...others].join(', ')}</span>
            <button type="button" onClick={() => merge(others, main)} className={SECONDARY_ACTION}>
              <span className="min-w-0 break-words">
                {t('favorites:library.tagTools.mergeInto', { tag: main })}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};

interface TagRowProps {
  insight: TagInsight;
  isKnown: (tag: string) => boolean;
  onOpen: () => void;
}

const TagRow: React.FC<TagRowProps> = ({ insight: { tag, count, partners }, isKnown, onOpen }) => {
  const { t } = useLanguage();
  const setModal = useSetAtom(modalAtom);
  const rename = useSetAtom(renameTagAtom);
  const deleteTag = useSetAtom(deleteTagAtom);
  const merge = useMergeTags();
  const [isRenaming, setIsRenaming] = useState(false);
  /** The focus returns to the button that opened the field. */
  const [hasRenamed, setHasRenamed] = useState(false);

  if (isRenaming) {
    return (
      <li className="py-2">
        <RenameForm
          name={tag}
          label={t('favorites:library.tagTools.newName', { tag })}
          maxLength={MAX_TAG_LENGTH}
          onRename={(to) => (isKnown(to) ? merge([tag], to) : rename({ from: tag, to }))}
          onDone={() => {
            setIsRenaming(false);
            setHasRenamed(true);
          }}
        />
      </li>
    );
  }
  const askToDelete = () =>
    setModal({
      type: 'confirmation',
      options: {
        title: t('favorites:library.tagTools.deleteTitle', { tag }),
        message: t('favorites:library.tagTools.deleteText', { count }),
        confirmLabel: t('common:delete'),
        onConfirm: () => deleteTag(tag),
      },
    });
  return (
    <li className="flex items-center gap-1 py-1">
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-md px-2 py-1 text-left hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board"
      >
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 break-words font-semibold">{tag}</span>
          {partners.length > 0 && (
            <span className="line-clamp-1 break-all text-sm text-soft">
              {t('favorites:library.tagTools.often', { tags: partners.join(', ') })}
            </span>
          )}
        </span>
        <span className="shrink-0 text-sm tabular-nums text-soft">
          {t('favorites:library.tagTools.finds', { count })}
        </span>
      </button>
      <button
        type="button"
        autoFocus={hasRenamed}
        onClick={() => setIsRenaming(true)}
        aria-label={t('favorites:library.tagTools.rename', { tag })}
        className={TOOL}
      >
        <Pencil className="h-5 w-5" aria-hidden />
      </button>
      <button
        type="button"
        onClick={askToDelete}
        aria-label={t('favorites:library.tagTools.delete', { tag })}
        className={TOOL}
      >
        <Trash2 className="h-5 w-5" aria-hidden />
      </button>
    </li>
  );
};

/** All own tags: how often they are used, what goes with them, and a way to tidy them up. */
export const TagsOverview: React.FC<{ onOpen: (filter: LibraryFilter) => void }> = ({ onOpen }) => {
  const { t } = useLanguage();
  const items = Object.values(useAtomValue(libraryItemsAtom));
  const insights = tagInsights(items);
  const tags = insights.map(({ tag }) => tag);
  const same = sameTags(tags);
  const untagged = items.filter((item) => item.tags.length === 0).length;

  // The pressed button is gone together with its tag.
  const pageRef = useRef<HTMLDivElement>(null);
  const names = tags.join('\n');
  const lastNames = useRef(names);
  useEffect(() => {
    if (lastNames.current === names) return;
    lastNames.current = names;
    // The question that was confirmed has to close first.
    const timer = setTimeout(() => takeLostFocus(pageRef.current), 100);
    return () => clearTimeout(timer);
  }, [names]);

  return (
    <div ref={pageRef} tabIndex={-1} className="space-y-5 outline-none">
      <div className="flex border-b-[3px] border-board">
        <LabelHeading>{t('favorites:library.tagTools.title')}</LabelHeading>
      </div>
      {tags.length === 0 && <EmptyState title={t('favorites:library.noTags')} />}
      {same.length > 0 && <SameTags groups={same} />}
      {tags.length > 0 && (
        <ul className="max-w-3xl divide-y divide-line">
          {insights.map((insight) => (
            <TagRow
              key={insight.tag}
              insight={insight}
              isKnown={(tag) => tags.includes(tag)}
              onOpen={() => onOpen({ type: 'tag', tag: insight.tag })}
            />
          ))}
        </ul>
      )}
      {untagged > 0 && (
        <button
          type="button"
          onClick={() => onOpen({ type: 'untagged' })}
          className={SECONDARY_ACTION}
        >
          {t('favorites:library.tagTools.untagged', { count: untagged })}
        </button>
      )}
    </div>
  );
};
