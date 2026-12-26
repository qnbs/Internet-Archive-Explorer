import { useSetAtom } from 'jotai';
import { Trash2 } from 'lucide-react';
import type React from 'react';
import { useEffect, useRef } from 'react';
import { NotesEditor, TagsEditor } from '@/components/library/EntryEditors';
import { EmptyState } from '@/components/ui/EmptyState';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import {
  deleteAIArchiveEntryAtom,
  updateAIArchiveEntryAtom,
  updateAIEntryTagsAtom,
} from '@/store/aiArchive';
import { modalAtom } from '@/store/app';
import type { AIArchiveEntry } from '@/types';
import { takeLostFocus } from '@/utils/focus';
import { readContent } from './entries';
import { SourceItemCard } from './SourceItemCard';

const Content: React.FC<{ entry: AIArchiveEntry }> = ({ entry }) => {
  const { t } = useLanguage();
  const { text, lists } = readContent(entry);
  return (
    <div className="max-w-[66ch] space-y-4">
      {text && <p className="whitespace-pre-wrap break-words leading-relaxed">{text}</p>}
      {lists.map(({ titleKey, words }) => (
        <section key={titleKey}>
          <h3 className="font-semibold">{t(titleKey)}</h3>
          <p className="break-words">{words.join(', ')}</p>
        </section>
      ))}
    </div>
  );
};

const Sources: React.FC<{ entry: AIArchiveEntry }> = ({ entry }) => {
  const { t } = useLanguage();
  const sources = [...(entry.source ? [entry.source] : []), ...(entry.sources ?? [])];
  if (sources.length === 0) return null;
  return (
    <section>
      <h3 className="font-semibold">
        {t(sources.length === 1 ? 'aiArchive:details.source' : 'aiArchive:details.sources')}
      </h3>
      <ul className="-mx-2">
        {sources.map((source) => (
          <li key={source.identifier}>
            <SourceItemCard source={source} />
          </li>
        ))}
      </ul>
    </section>
  );
};

interface AIArchiveDetailContentProps {
  selectedEntry: AIArchiveEntry;
  /** Off where a dialog already shows the title. */
  hasTitle?: boolean;
}

/** A text with its sources, tags and notes; the caller provides frame and scrolling. */
export const AIArchiveDetailContent: React.FC<AIArchiveDetailContentProps> = ({
  selectedEntry: entry,
  hasTitle = true,
}) => {
  const { t, language } = useLanguage();
  const setModal = useSetAtom(modalAtom);
  const deleteEntry = useSetAtom(deleteAIArchiveEntryAtom);
  const updateTags = useSetAtom(updateAIEntryTagsAtom);
  const updateEntry = useSetAtom(updateAIArchiveEntryAtom);

  const askToDelete = () =>
    setModal({
      type: 'confirmation',
      options: {
        title: t('aiArchive:details.deleteTitle'),
        message: t('aiArchive:details.deleteMessage'),
        confirmLabel: t('common:delete'),
        onConfirm: () => deleteEntry(entry.id),
      },
    });

  return (
    <div className="space-y-6">
      <header>
        {hasTitle && <h2 className="text-xl font-bold">{t(`aiArchive:types.${entry.type}`)}</h2>}
        <p className="text-soft">
          {new Date(entry.timestamp).toLocaleString(language, {
            dateStyle: 'long',
            timeStyle: 'short',
          })}
        </p>
        {entry.origin && (
          <p className="text-sm text-soft [overflow-wrap:anywhere]">
            {entry.origin.provider} · {entry.origin.model}
            {entry.origin.actualModel && entry.origin.actualModel !== entry.origin.model
              ? ' → ' + entry.origin.actualModel
              : ''}
            {typeof entry.origin.cost === 'number' ? ' · ' + entry.origin.cost + ' USD' : ''}
          </p>
        )}
      </header>
      <Content entry={entry} />
      <Sources entry={entry} />
      <TagsEditor tags={entry.tags} onChange={(tags) => updateTags({ id: entry.id, tags })} />
      <NotesEditor
        key={entry.id}
        savedNotes={entry.userNotes || ''}
        onSave={(userNotes) => updateEntry({ ...entry, userNotes })}
      />
      <button type="button" onClick={askToDelete} className={SECONDARY_ACTION}>
        <Trash2 className="h-5 w-5" aria-hidden />
        {t('aiArchive:details.delete')}
      </button>
    </div>
  );
};

/** The text next to the list on wide screens. It stays in sight while the list scrolls. */
export const AIArchiveDetailPane: React.FC<{ selectedEntry: AIArchiveEntry | null }> = ({
  selectedEntry,
}) => {
  const { t } = useLanguage();
  const emptyRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  // After deleting a text, its button is gone. Not on the first visit, where nothing was pressed.
  useEffect(() => {
    if (wasOpen.current && !selectedEntry) takeLostFocus(emptyRef.current);
    wasOpen.current = selectedEntry !== null;
  }, [selectedEntry]);

  if (!selectedEntry) {
    return (
      <div ref={emptyRef} tabIndex={-1} className="outline-none">
        <EmptyState title={t('aiArchive:details.select')} />
      </div>
    );
  }
  return (
    <div className="sticky top-24 max-h-[calc(100dvh-7rem)] self-start overflow-y-auto rounded-lg border-2 border-line p-5">
      <AIArchiveDetailContent selectedEntry={selectedEntry} />
    </div>
  );
};
