import { useAtom, useAtomValue } from 'jotai';
import type React from 'react';
import { useEffect } from 'react';
import {
  AIArchiveDetailContent,
  AIArchiveDetailPane,
} from '@/components/ai-archive/AIArchiveDetailPane';
import { AIArchiveList } from '@/components/ai-archive/AIArchiveList';
import { AIArchiveNav, LANGUAGE_NAMES } from '@/components/ai-archive/AIArchiveNav';
import { LabelHeading } from '@/components/shelf/LabelHeading';
import { ShelfPicker } from '@/components/shelf/ShelfNav';
import { EmptyState } from '@/components/ui/EmptyState';
import { PRIMARY_ACTION } from '@/components/ui/formStyles';
import { Modal } from '@/components/ui/Modal';
import { useLanguage } from '@/hooks/useLanguage';
import { useMediaQuery, WIDE_LAYOUT } from '@/hooks/useMediaQuery';
import { useNavigation } from '@/hooks/useNavigation';
import {
  aiArchiveAtom,
  aiArchiveFilterAtom,
  filteredAndSortedEntriesAtom,
  selectedAIEntryIdAtom,
} from '@/store/aiArchive';

/** What the open shelf is called. */
const useShelfName = (): string => {
  const { t } = useLanguage();
  const filter = useAtomValue(aiArchiveFilterAtom);
  switch (filter.type) {
    case 'generation':
      return t(`aiArchive:types.${filter.generationType}`);
    case 'language':
      return LANGUAGE_NAMES[filter.language];
    case 'tag':
      return filter.tag;
    default:
      return t('aiArchive:filters.all');
  }
};

/** The text beside the list, or above it on a small screen. */
const Details: React.FC<{ isWide: boolean }> = ({ isWide }) => {
  const { t } = useLanguage();
  const [selectedId, setSelectedId] = useAtom(selectedAIEntryIdAtom);
  const entries = useAtomValue(filteredAndSortedEntriesAtom);
  const entry = entries.find(({ id }) => id === selectedId);

  // Otherwise the text would open again by itself when the filter is taken away.
  const isGone = selectedId !== null && !entry;
  useEffect(() => {
    if (isGone) setSelectedId(null);
  }, [isGone, setSelectedId]);

  if (entries.length === 0) return null;
  if (isWide) return <AIArchiveDetailPane selectedEntry={entry ?? null} />;
  if (!entry) return null;
  return (
    <Modal
      title={t(`aiArchive:types.${entry.type}`)}
      onClose={() => setSelectedId(null)}
      size="full"
    >
      <AIArchiveDetailContent selectedEntry={entry} hasTitle={false} />
    </Modal>
  );
};

/** Everything the AI has written, to read again, sort and search. */
const AIArchiveView: React.FC = () => {
  const { t } = useLanguage();
  const isWide = useMediaQuery(WIDE_LAYOUT);
  const isEmpty = useAtomValue(aiArchiveAtom).length === 0;
  const name = useShelfName();
  const { navigateTo } = useNavigation();
  const title = <h1 className="sr-only">{t('sideMenu:aiArchive')}</h1>;

  if (isEmpty) {
    return (
      <>
        {title}
        <EmptyState title={t('aiArchive:empty.title')} text={t('aiArchive:empty.description')}>
          <button
            type="button"
            onClick={() => navigateTo('storyteller')}
            className={PRIMARY_ACTION}
          >
            {t('aiArchive:empty.action')}
          </button>
        </EmptyState>
      </>
    );
  }
  return (
    <>
      {title}
      <div className="flex flex-col gap-6 pt-2 lg:flex-row lg:gap-8">
        <div className="shrink-0 lg:w-60">
          {isWide ? (
            <AIArchiveNav />
          ) : (
            <ShelfPicker
              label={t('favorites:library.shelfNamed', { name })}
              title={t('favorites:library.shelves')}
            >
              {(close) => <AIArchiveNav onChosen={close} />}
            </ShelfPicker>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-5">
          <div className="flex border-b-[3px] border-board">
            <LabelHeading>{name}</LabelHeading>
          </div>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <AIArchiveList />
            <Details isWide={isWide} />
          </div>
        </div>
      </div>
    </>
  );
};

export default AIArchiveView;
