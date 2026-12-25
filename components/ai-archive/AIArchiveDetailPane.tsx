import { useSetAtom } from 'jotai';
import type React from 'react';
import { BrainIcon, TrashIcon } from '@/components/Icons';
import { useLanguage } from '@/hooks/useLanguage';
import {
  deleteAIArchiveEntryAtom,
  updateAIArchiveEntryAtom,
  updateAIEntryTagsAtom,
} from '@/store/aiArchive';
import { modalAtom } from '@/store/app';
import type {
  AIArchiveEntry,
  ExtractedEntities,
  ImageAnalysisResult,
  MagicOrganizeResult,
} from '@/types';
import { AIGenerationType } from '@/types';
import { NotesEditor, TagsEditor } from '../library/EntryEditors';
import { SourceItemCard } from './SourceItemCard';

const ContentRenderer: React.FC<{ entry: AIArchiveEntry }> = ({ entry }) => {
  const { t } = useLanguage();
  const content = entry.content;

  if (typeof content === 'string') {
    return <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{content}</p>;
  }

  if (entry.type === AIGenerationType.Entities) {
    const entities = content as ExtractedEntities;
    return (
      <div className="space-y-3 text-sm">
        {entities.people.length > 0 && (
          <div>
            <h4 className="font-semibold text-gray-600 dark:text-gray-400 mb-1">
              {t('common:people')}
            </h4>
            <p>{entities.people.join(', ')}</p>
          </div>
        )}
        {entities.places.length > 0 && (
          <div>
            <h4 className="font-semibold text-gray-600 dark:text-gray-400 mb-1">
              {t('common:places')}
            </h4>
            <p>{entities.places.join(', ')}</p>
          </div>
        )}
        {entities.organizations.length > 0 && (
          <div>
            <h4 className="font-semibold text-gray-600 dark:text-gray-400 mb-1">
              {t('common:organizations')}
            </h4>
            <p>{entities.organizations.join(', ')}</p>
          </div>
        )}
        {entities.dates.length > 0 && (
          <div>
            <h4 className="font-semibold text-gray-600 dark:text-gray-400 mb-1">
              {t('common:dates')}
            </h4>
            <p>{entities.dates.join(', ')}</p>
          </div>
        )}
      </div>
    );
  }

  if (entry.type === AIGenerationType.ImageAnalysis) {
    const analysis = content as ImageAnalysisResult;
    return (
      <div className="space-y-3 text-sm">
        <p className="italic">"{analysis.description}"</p>
        <div className="flex flex-wrap gap-2">
          {analysis.tags.map((t) => (
            <span
              key={t}
              className="bg-gray-100 dark:bg-gray-700 text-accent-700 dark:text-accent-300 px-2 py-1 rounded-full text-xs"
            >
              {t}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (entry.type === AIGenerationType.MagicOrganize) {
    const suggestions = content as MagicOrganizeResult;
    return (
      <div className="space-y-3 text-sm">
        <div>
          <h4 className="font-semibold text-gray-600 dark:text-gray-400 mb-1">
            {t('favorites:magicOrganize.suggestedTags')}
          </h4>
          <p>{suggestions.tags.join(', ')}</p>
        </div>
        <div>
          <h4 className="font-semibold text-gray-600 dark:text-gray-400 mb-1">
            {t('favorites:magicOrganize.suggestedCollections')}
          </h4>
          <p>{suggestions.collections.join(', ')}</p>
        </div>
      </div>
    );
  }

  return <p className="text-gray-600 dark:text-gray-500">Cannot display this content type.</p>;
};

/** Editable details of one entry; the caller provides frame and scrolling. */
export const AIArchiveDetailContent: React.FC<{ selectedEntry: AIArchiveEntry }> = ({
  selectedEntry,
}) => {
  const { t, language } = useLanguage();
  const setModal = useSetAtom(modalAtom);
  const deleteEntry = useSetAtom(deleteAIArchiveEntryAtom);
  const updateTags = useSetAtom(updateAIEntryTagsAtom);
  const updateEntry = useSetAtom(updateAIArchiveEntryAtom);

  const handleDelete = () => {
    setModal({
      type: 'confirmation',
      options: {
        title: t('aiArchive:details.deleteTitle'),
        message: t('aiArchive:details.deleteMessage'),
        onConfirm: () => deleteEntry(selectedEntry.id),
      },
    });
  };

  const date = new Date(selectedEntry.timestamp).toLocaleString(language, {
    dateStyle: 'long',
    timeStyle: 'short',
  });

  return (
    <div>
      <header className="flex-shrink-0 pb-3 flex items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700">
        <div className="min-w-0">
          <h2 className="text-md font-bold text-gray-900 dark:text-white truncate">
            {t(`aiArchive:types.${selectedEntry.type}`)}
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 truncate">{date}</p>
        </div>
        <button
          type="button"
          onClick={handleDelete}
          aria-label={t('common:delete')}
          className="ml-auto p-2 text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 rounded-full"
        >
          <TrashIcon className="w-5 h-5" />
        </button>
      </header>

      <div className="mt-4 space-y-4">
        {selectedEntry.source && <SourceItemCard source={selectedEntry.source} />}
        {selectedEntry.sources && (
          <div className="mt-1">
            <h4 className="font-semibold text-gray-700 dark:text-gray-300 mb-2">
              {t('aiArchive:details.sources')}
            </h4>
            <div className="space-y-2">
              {selectedEntry.sources.map((s) => (
                <SourceItemCard key={s.identifier} source={s} />
              ))}
            </div>
          </div>
        )}

        <div className="prose prose-sm dark:prose-invert max-w-none">
          <ContentRenderer entry={selectedEntry} />
        </div>

        <TagsEditor
          tags={selectedEntry.tags}
          onChange={(tags) => updateTags({ id: selectedEntry.id, tags })}
        />
        <NotesEditor
          key={selectedEntry.id}
          savedNotes={selectedEntry.userNotes || ''}
          onSave={(notes) => updateEntry({ ...selectedEntry, userNotes: notes })}
        />
      </div>
    </div>
  );
};

/** Detail column next to the list on wide screens. */
export const AIArchiveDetailPane: React.FC<{ selectedEntry: AIArchiveEntry | null }> = ({
  selectedEntry,
}) => {
  const { t } = useLanguage();

  if (!selectedEntry) {
    return (
      <div className="hidden md:flex flex-col items-center justify-center h-full text-center text-gray-600 dark:text-gray-500 p-8 bg-white dark:bg-gray-800/60 rounded-xl">
        <BrainIcon className="w-16 h-16 text-gray-700 mb-4" />
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
          {t('aiArchive:details.select')}
        </h2>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto rounded-xl bg-white p-4 dark:bg-gray-800/60">
      <AIArchiveDetailContent selectedEntry={selectedEntry} />
    </div>
  );
};
